import { useMemo, useState } from "react";

/* ===== localStorage keys ===== */
const LS_CLIENTS = "crm_clients_v4";
const LS_USERS = "crm_users_v1";

/* ===== Helpers ===== */
function n(v) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}
function fmt(amount, currency) {
  const a = n(amount);
  const cur = (currency || "$").trim();
  return `${a.toFixed(0)}${cur}`;
}
function fullName(c) {
  return `${(c.firstName || "").trim()} ${(c.lastName || "").trim()}`.trim() || "—";
}
function flagOf(countryRaw) {
  const c = (countryRaw || "").trim().toLowerCase();
  if (c === "latvia" || c === "latviya") return "🇱🇻";
  if (c === "gruziya" || c === "georgia") return "🇬🇪";
  if (c === "rossiya" || c === "rassiya" || c === "russia") return "🇷🇺";
  if (c === "turkiya" || c === "turkey") return "🇹🇷";
  if (c === "moldova" || c === "maldova") return "🇲🇩";
  if (c === "bolgariya" || c === "bulgaria") return "🇧🇬";
  if (c === "litva" || c === "lithuania") return "🇱🇹";
  if (c === "slovakiya" || c === "slovakia") return "🇸🇰";
  if (c === "polsha" || c === "poland") return "🇵🇱";
  if (c === "finlandiya" || c === "finland") return "🇫🇮";
  return "🏳️";
}

/* ===== Finance calculations per client ===== */
function calcClient(c) {
  const plan1 = n(c.plan1);
  const plan2 = n(c.plan2);
  const plan3 = n(c.plan3);
  const paid1 = n(c.paid1);
  const paid2 = n(c.paid2);
  const paid3 = n(c.paid3);

  const contractTotal = n(c.contractTotal);
  const totalPaid = paid1 + paid2 + paid3;

  const redDebt = Math.max(0, plan1 - paid1); // qarz (1chi)
  const blueExpected = Math.max(0, plan2 - paid2) + Math.max(0, plan3 - paid3); // 2-3 kutilyapti
  const operatorPaid = n(c.operatorPaid);

  return {
    plan1, plan2, plan3,
    paid1, paid2, paid3,
    contractTotal, totalPaid,
    redDebt, blueExpected,
    operatorPaid,
  };
}

/* ===== Users defaults ===== */
function defaultUsers() {
  return [
    { id: "admin-1", role: "admin", login: "admin", password: "admin", fullName: "Admin", isActive: true },
  ];
}
function loadUsers() {
  const saved = localStorage.getItem(LS_USERS);
  if (!saved) {
    const init = defaultUsers();
    localStorage.setItem(LS_USERS, JSON.stringify(init));
    return init;
  }
  try {
    const u = JSON.parse(saved);
    if (Array.isArray(u) && u.length) return u;
    const init = defaultUsers();
    localStorage.setItem(LS_USERS, JSON.stringify(init));
    return init;
  } catch {
    const init = defaultUsers();
    localStorage.setItem(LS_USERS, JSON.stringify(init));
    return init;
  }
}
function saveUsers(users) {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

/* ===== Clients defaults ===== */
function defaultClients() {
  return [
    {
      id: 1,
      country: "Latvia",
      firstName: "Behzod",
      lastName: "Hikmatillayev",
      city: "Farg'ona",
      status: "Ijroda",
      owner: "admin",
      phone: "+998901234567",
      address: "Farg'ona, ...",
      nationality: "UZ",
      passportNo: "AA1234567",
      passportIssue: "2023-05-10",
      passportExpiry: "2033-05-10",
      currency: "$",
      contractTotal: 2000,
      plan1: 500, plan2: 750, plan3: 750,
      paid1: 300, paid2: 0, paid3: 0,
      operatorPaid: 50,
    },
    {
      id: 2,
      country: "Gruziya",
      firstName: "Ali",
      lastName: "Karimov",
      city: "Toshkent",
      status: "Priglasheniya keldi",
      owner: "admin",
      phone: "+998933334455",
      address: "Toshkent, ...",
      nationality: "UZ",
      passportNo: "AB7654321",
      passportIssue: "2022-02-01",
      passportExpiry: "2032-02-01",
      currency: "$",
      contractTotal: 1200,
      plan1: 300, plan2: 450, plan3: 450,
      paid1: 300, paid2: 0, paid3: 0,
      operatorPaid: 30,
    },
  ];
}
function loadClients() {
  const saved = localStorage.getItem(LS_CLIENTS);
  if (!saved) {
    const init = defaultClients();
    localStorage.setItem(LS_CLIENTS, JSON.stringify(init));
    return init;
  }
  try {
    const c = JSON.parse(saved);
    if (Array.isArray(c)) return c;
    const init = defaultClients();
    localStorage.setItem(LS_CLIENTS, JSON.stringify(init));
    return init;
  } catch {
    const init = defaultClients();
    localStorage.setItem(LS_CLIENTS, JSON.stringify(init));
    return init;
  }
}

/* ================= APP ================= */
export default function App() {
  const [page, setPage] = useState("login"); // login | home | users
  const [session, setSession] = useState(null); // {id, role, login, fullName}

  const [users, setUsers] = useState(() => loadUsers());

  function updateUsers(next) {
    setUsers(next);
    saveUsers(next);
  }

  const logout = () => {
    setSession(null);
    setPage("login");
  };

  if (page === "login") {
    return (
      <Login
        users={users}
        onLogin={(s) => {
          setSession(s);
          setPage("home");
        }}
      />
    );
  }

  if (!session) return null;

  if (page === "users") {
    return (
      <UsersManager
        session={session}
        users={users}
        setUsers={updateUsers}
        onBack={() => setPage("home")}
        onLogout={logout}
      />
    );
  }

  return (
    <Home
      session={session}
      users={users}
      onOpenUsers={() => setPage("users")}
      onLogout={logout}
    />
  );
}

/* ================= LOGIN ================= */
function Login({ users, onLogin }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e) => {
    e.preventDefault();

    const l = login.trim().toLowerCase();
    const p = password.trim();

    const u = users.find(
      (x) => (x.login || "").toLowerCase() === l && (x.password || "") === p
    );

    if (!u) {
      alert("Login yoki parol xato!");
      return;
    }
    if (!u.isActive) {
      alert("Profil o‘chirilgan (active emas). Admin bilan bog‘laning.");
      return;
    }

    onLogin({
      id: u.id,
      role: u.role,
      login: u.login,
      fullName: u.fullName || u.login,
    });
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={{ margin: 0 }}>CRM — Kirish</h2>
        <div style={styles.sub}>
          Default admin: <b>admin / admin</b>
        </div>

        <form onSubmit={submit} style={styles.form}>
          <input
            placeholder="Login"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            style={styles.input}
          />
          <input
            placeholder="Parol"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
          />
          <button style={styles.button}>Kirish</button>
        </form>
      </div>
    </div>
  );
}

/* ================= USERS MANAGER (ADMIN ONLY) ================= */
function UsersManager({ session, users, setUsers, onBack, onLogout }) {
  const isAdmin = session.role === "admin";
  if (!isAdmin) {
    return (
      <div style={styles.clientsPage}>
        <div style={styles.topBar}>
          <b>Users</b>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={styles.backBtn} onClick={onBack}>← Orqaga</button>
            <button onClick={onLogout} style={styles.logout}>Chiqish</button>
          </div>
        </div>
        <div style={styles.infoLine}>
          Bu bo‘lim faqat <b>admin</b> uchun.
        </div>
      </div>
    );
  }

  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(makeEmptyUser());

  const list = useMemo(() => {
    const copy = [...users];
    copy.sort((a, b) => (a.role || "").localeCompare(b.role || "") || (a.login || "").localeCompare(b.login || ""));
    return copy;
  }, [users]);

  function openAdd() {
    setEditId(null);
    setForm(makeEmptyUser());
    setShow(true);
  }
  function openEdit(u) {
    setEditId(u.id);
    setForm({ ...makeEmptyUser(), ...u });
    setShow(true);
  }

  function submit(e) {
    e.preventDefault();
    const login = form.login.trim();
    const password = form.password.trim();
    const fullName = form.fullName.trim();

    if (!login || !password) {
      alert("Login va parol majburiy!");
      return;
    }

    const exists = users.find(
      (u) => (u.login || "").toLowerCase() === login.toLowerCase() && u.id !== editId
    );
    if (exists) {
      alert("Bu login allaqachon bor!");
      return;
    }

    const clean = {
      ...form,
      login,
      password,
      fullName: fullName || login,
      isActive: !!form.isActive,
    };

    if (editId) {
      setUsers(users.map((u) => (u.id === editId ? { ...u, ...clean } : u)));
    } else {
      setUsers([...users, { ...clean, id: `u-${Date.now()}` }]);
    }

    setShow(false);
    setEditId(null);
    setForm(makeEmptyUser());
  }

  function removeUser(id) {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    if (u.role === "admin") {
      alert("Admin profilini o‘chirish mumkin emas.");
      return;
    }
    if (!confirm("Profilni o‘chirasizmi?")) return;
    setUsers(users.filter((x) => x.id !== id));
  }

  function toggleActive(id) {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    if (u.role === "admin") return;
    setUsers(users.map((x) => (x.id === id ? { ...x, isActive: !x.isActive } : x)));
  }

  return (
    <div style={styles.clientsPage}>
      <div style={styles.topBar}>
        <b>Admin — Profillar (login/parol)</b>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button style={styles.addBtn} onClick={openAdd}>+ Profil qo‘shish</button>
          <button style={styles.backBtn} onClick={onBack}>← Orqaga</button>
          <button onClick={onLogout} style={styles.logout}>Chiqish</button>
        </div>
      </div>

      <div style={styles.infoLine}>
        Admin operator va direktor uchun <b>login/parol</b> yaratadi, disable qiladi yoki o‘chiradi.
      </div>

      {list.map((u) => (
        <div key={u.id} style={styles.clientCard}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontWeight: 900 }}>
                {u.fullName || u.login}{" "}
                <span style={{ opacity: 0.7, fontWeight: 700 }}>
                  ({u.role})
                </span>
              </div>
              <div style={{ opacity: 0.8, fontSize: 12 }}>
                Login: <b>{u.login}</b> • Status:{" "}
                <b style={{ color: u.isActive ? "#22c55e" : "#ef4444" }}>
                  {u.isActive ? "Active" : "Disabled"}
                </b>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              {u.role !== "admin" && (
                <button
                  style={u.isActive ? styles.badBtn : styles.okBtn}
                  onClick={() => toggleActive(u.id)}
                  title="Active/Disable"
                >
                  {u.isActive ? "Disable" : "Active"}
                </button>
              )}
              <button style={styles.editBtn} onClick={() => openEdit(u)}>✏️</button>
              <button style={styles.deleteBtn} onClick={() => removeUser(u.id)}>🗑️</button>
            </div>
          </div>
        </div>
      ))}

      {show && (
        <div style={styles.modalBackdrop} onClick={() => setShow(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalTitle}>
              {editId ? "Profilni tahrirlash" : "Yangi profil"}
            </div>

            <form onSubmit={submit} style={styles.modalForm}>
              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Role</div>
                  <select
                    style={styles.input}
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="operator">Operator</option>
                    <option value="director">Direktor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <div style={styles.label}>Full name</div>
                  <input
                    style={styles.input}
                    placeholder="Ism familiya"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
              </div>

              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Login</div>
                  <input
                    style={styles.input}
                    placeholder="masalan: jasur"
                    value={form.login}
                    onChange={(e) => setForm({ ...form, login: e.target.value })}
                  />
                </div>
                <div>
                  <div style={styles.label}>Parol</div>
                  <input
                    style={styles.input}
                    placeholder="masalan: 12345"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={!!form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span style={{ opacity: 0.85 }}>Active</span>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button style={styles.button} type="submit">Saqlash</button>
                <button type="button" style={styles.cancelBtn} onClick={() => setShow(false)}>
                  Bekor qilish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function makeEmptyUser() {
  return { role: "operator", login: "", password: "", fullName: "", isActive: true };
}

/* ================= HOME (CRM) ================= */
function Home({ session, users, onOpenUsers, onLogout }) {
  const isAdmin = session.role === "admin";
  const isDirector = session.role === "director";
  const isOperator = session.role === "operator";
  const canSeeFinance = isAdmin || isDirector;

  const [clients, setClients] = useState(() => loadClients());

  function persist(next) {
    setClients(next);
    localStorage.setItem(LS_CLIENTS, JSON.stringify(next));
  }

  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);

  // + New Client modal
  const [showAddClient, setShowAddClient] = useState(false);
  const [newClient, setNewClient] = useState(() => makeEmptyClient(session.login));

  function openAddClient() {
    setNewClient(makeEmptyClient(session.login));
    setShowAddClient(true);
  }

  function addClientSave(e) {
    e.preventDefault();
    if (!newClient.country.trim()) return alert("Mamlakatni kiriting!");
    if (!newClient.firstName.trim()) return alert("Ismni kiriting!");
    if (!newClient.lastName.trim()) return alert("Familiyani kiriting!");

    const client = {
      ...newClient,
      id: Date.now(),
      owner: (newClient.owner || session.login || "").trim(),
      currency: (newClient.currency || "$").trim() || "$",
      contractTotal: n(newClient.contractTotal),
      plan1: n(newClient.plan1),
      plan2: n(newClient.plan2),
      plan3: n(newClient.plan3),
      paid1: n(newClient.paid1),
      paid2: n(newClient.paid2),
      paid3: n(newClient.paid3),
      operatorPaid: n(newClient.operatorPaid),
    };

    persist([client, ...clients]);
    setShowAddClient(false);
    // yangi mijoz qo‘shilgandan keyin shu mamlakatga kirib qo‘yamiz:
    setSelectedClientId(null);
    setSelectedCountry(null);
  }

  const operators = useMemo(() => {
    return users
      .filter((u) => u.role === "operator" && u.isActive)
      .map((u) => u.login)
      .sort((a, b) => a.localeCompare(b));
  }, [users]);

  const visibleClients = useMemo(() => {
    if (!isOperator) return clients;
    const me = (session.login || "").trim().toLowerCase();
    return clients.filter((c) => (c.owner || "").toLowerCase() === me);
  }, [clients, isOperator, session.login]);

  const countryGroups = useMemo(() => {
    const map = new Map();
    for (const c of visibleClients) {
      const key = (c.country || "Boshqa").trim() || "Boshqa";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(c);
    }
    const entries = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    for (const [, arr] of entries) arr.sort((x, y) => fullName(x).localeCompare(fullName(y)));
    return entries;
  }, [visibleClients]);

  const countrySummaries = useMemo(() => {
    const res = new Map();
    for (const [country, list] of countryGroups) {
      const byCur = new Map();
      for (const c of list) {
        const cur = (c.currency || "$").trim() || "$";
        if (!byCur.has(cur)) byCur.set(cur, { contract: 0, paid: 0, redDebt: 0, blueExpected: 0, operatorPaid: 0 });
        const cal = calcClient(c);
        const agg = byCur.get(cur);
        agg.contract += cal.contractTotal;
        agg.paid += cal.totalPaid;
        agg.redDebt += cal.redDebt;
        agg.blueExpected += cal.blueExpected;
        agg.operatorPaid += cal.operatorPaid;
      }
      res.set(country, byCur);
    }
    return res;
  }, [countryGroups]);

  const listForSelectedCountry = useMemo(() => {
    if (!selectedCountry) return [];
    const found = countryGroups.find(([c]) => c === selectedCountry);
    return found ? found[1] : [];
  }, [selectedCountry, countryGroups]);

  const selectedClient = useMemo(() => {
    if (!selectedClientId) return null;
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [selectedClientId, clients]);

  const title = selectedClient
    ? "Klient kartasi"
    : selectedCountry
    ? `${selectedCountry} — mijozlar`
    : "Mamlakatlar";

  return (
    <div style={styles.clientsPage}>
      <div style={styles.topBar}>
        <b>{title}</b>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div style={styles.roleBadge}>
            Role: {session.role} ({session.login})
          </div>

          {isAdmin && (
            <>
              <button style={styles.addBtn} onClick={openAddClient}>
                + Yangi mijoz
              </button>
              <button style={styles.addBtn} onClick={onOpenUsers}>
                Users
              </button>
            </>
          )}

          {selectedClient && (
            <button style={styles.backBtn} onClick={() => setSelectedClientId(null)}>
              ← Orqaga
            </button>
          )}

          {!selectedClient && selectedCountry && (
            <button style={styles.backBtn} onClick={() => setSelectedCountry(null)}>
              ← Orqaga
            </button>
          )}

          <button onClick={onLogout} style={styles.logout}>
            Chiqish
          </button>
        </div>
      </div>

      {isOperator && (
        <div style={styles.infoLine}>
          Operator: <b>{session.login}</b> — faqat o‘zingizniki ko‘rinadi
        </div>
      )}

      {/* Country tiles */}
      {!selectedCountry && !selectedClient && (
        <div style={styles.tilesGrid}>
          {countryGroups.map(([country, list]) => {
            const byCur = countrySummaries.get(country);
            const anyCur = byCur ? Array.from(byCur.entries()) : [];
            return (
              <button
                key={country}
                style={styles.countryTile}
                onClick={() => setSelectedCountry(country)}
              >
                <div style={styles.tileFlag}>{flagOf(country)}</div>
                <div style={styles.tileContent}>
                  <div style={styles.tileTitle}>{country}</div>
                  <div style={styles.tileCount}>{list.length} ta mijoz</div>

                  {canSeeFinance && anyCur.length > 0 && (
                    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                      {anyCur.map(([cur, s]) => (
                        <div key={cur} style={styles.sumRow}>
                          <div style={styles.sumLine}>
                            <span style={{ opacity: 0.75 }}>Dogovor:</span>{" "}
                            <b>{fmt(s.contract, cur)}</b>
                          </div>
                          <div style={styles.sumBadges}>
                            <span style={styles.badgeGray}>To‘lov: {fmt(s.paid, cur)}</span>
                            <span style={styles.badgeRed}>Qarz: {fmt(s.redDebt, cur)}</span>
                            <span style={styles.badgeBlue}>Kutilyapti: {fmt(s.blueExpected, cur)}</span>
                            <span style={styles.badgeGreen}>Operator: {fmt(s.operatorPaid, cur)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Country list */}
      {selectedCountry && !selectedClient && (
        <div style={{ marginTop: 12 }}>
          {listForSelectedCountry.map((c) => {
            const cal = calcClient(c);
            const isRed = cal.redDebt > 0;

            return (
              <div
                key={c.id}
                style={{
                  ...styles.clientCard,
                  ...(isRed ? styles.clientCardRed : {}),
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 900 }}>{fullName(c)}</div>
                    <div style={{ opacity: 0.8, fontSize: 12 }}>
                      Shahar: {c.city || "—"} • Status: {c.status || "—"} • Operator: {c.owner || "—"}
                    </div>
                  </div>
                  <button style={styles.openBtn} onClick={() => setSelectedClientId(c.id)}>
                    Ochish →
                  </button>
                </div>

                {canSeeFinance && (
                  <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span style={styles.badgeGray}>Dogovor: {fmt(cal.contractTotal, c.currency)}</span>
                    <span style={styles.badgeGray}>To‘lov: {fmt(cal.totalPaid, c.currency)}</span>
                    <span style={styles.badgeRed}>Qarz(1): {fmt(cal.redDebt, c.currency)}</span>
                    <span style={styles.badgeBlue}>2-3 kutilyapti: {fmt(cal.blueExpected, c.currency)}</span>
                    <span style={styles.badgeGreen}>Operator: {fmt(cal.operatorPaid, c.currency)}</span>
                  </div>
                )}

                {isOperator && (
                  <div style={{ marginTop: 10 }}>
                    <span style={styles.badgeGreen}>Men olgan: {fmt(cal.operatorPaid, c.currency)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Client detail */}
      {selectedClient && (
        <div style={{ marginTop: 12 }}>
          <div style={styles.detailCard}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>{fullName(selectedClient)}</div>
            <div style={{ opacity: 0.8, fontSize: 12 }}>
              {selectedClient.country} • {selectedClient.city} • {selectedClient.status}
            </div>

            <div style={styles.hr} />
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Klient ma’lumotlari</div>

            <div style={styles.kvGrid}>
              <KV k="Telefon" v={selectedClient.phone || "—"} />
              <KV k="Turar joy" v={selectedClient.address || "—"} />
              <KV k="Fuqaroligi" v={selectedClient.nationality || "—"} />
              <KV k="Pasport №" v={selectedClient.passportNo || "—"} />
              <KV k="Berilgan sana" v={selectedClient.passportIssue || "—"} />
              <KV k="Amal muddati" v={selectedClient.passportExpiry || "—"} />
              <KV k="Operator" v={selectedClient.owner || "—"} />
            </div>

            <div style={styles.hr} />

            {canSeeFinance ? (
              <div>
                <div style={{ fontWeight: 900, marginBottom: 6 }}>Dogovor va to‘lovlar (ruchnoy)</div>

                {(() => {
                  const cal = calcClient(selectedClient);
                  return (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <span style={styles.badgeGray}>Dogovor: {fmt(cal.contractTotal, selectedClient.currency)}</span>
                      <span style={styles.badgeGray}>To‘lov: {fmt(cal.totalPaid, selectedClient.currency)}</span>
                      <span style={styles.badgeRed}>Qarz(1): {fmt(cal.redDebt, selectedClient.currency)}</span>
                      <span style={styles.badgeBlue}>Kutilyapti(2-3): {fmt(cal.blueExpected, selectedClient.currency)}</span>
                      <span style={styles.badgeGreen}>Operator: {fmt(cal.operatorPaid, selectedClient.currency)}</span>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <span style={styles.badgeGreen}>
                Men olgan: {fmt(calcClient(selectedClient).operatorPaid, selectedClient.currency)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ADD CLIENT MODAL */}
      {showAddClient && (
        <div style={styles.modalBackdrop} onClick={() => setShowAddClient(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalTitle}>+ Yangi mijoz qo‘shish</div>

            <form onSubmit={addClientSave} style={styles.modalForm}>
              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Mamlakat</div>
                  <input
                    style={styles.input}
                    placeholder="Latvia / Gruziya ..."
                    value={newClient.country}
                    onChange={(e) => setNewClient({ ...newClient, country: e.target.value })}
                  />
                </div>
                <div>
                  <div style={styles.label}>Shahar</div>
                  <input
                    style={styles.input}
                    placeholder="Topshirgan shahar"
                    value={newClient.city}
                    onChange={(e) => setNewClient({ ...newClient, city: e.target.value })}
                  />
                </div>
              </div>

              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Ism</div>
                  <input
                    style={styles.input}
                    value={newClient.firstName}
                    onChange={(e) => setNewClient({ ...newClient, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <div style={styles.label}>Familiya</div>
                  <input
                    style={styles.input}
                    value={newClient.lastName}
                    onChange={(e) => setNewClient({ ...newClient, lastName: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <div style={styles.label}>Status</div>
                <input
                  style={styles.input}
                  placeholder="Ijroda / Visa keldi / ..."
                  value={newClient.status}
                  onChange={(e) => setNewClient({ ...newClient, status: e.target.value })}
                />
              </div>

              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Operator (login)</div>
                  <select
                    style={styles.input}
                    value={newClient.owner}
                    onChange={(e) => setNewClient({ ...newClient, owner: e.target.value })}
                  >
                    <option value={session.login}>{session.login} (men)</option>
                    {operators.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div style={styles.label}>Valyuta</div>
                  <select
                    style={styles.input}
                    value={newClient.currency}
                    onChange={(e) => setNewClient({ ...newClient, currency: e.target.value })}
                  >
                    <option value="$">$</option>
                    <option value=" so'm">so'm</option>
                  </select>
                </div>
              </div>

              <div style={styles.grid2}>
                <div>
                  <div style={styles.label}>Dogovor summasi</div>
                  <input
                    style={styles.input}
                    inputMode="numeric"
                    value={newClient.contractTotal}
                    onChange={(e) => setNewClient({ ...newClient, contractTotal: e.target.value })}
                  />
                </div>
                <div>
                  <div style={styles.label}>Operator uslugasi (to‘langan)</div>
                  <input
                    style={styles.input}
                    inputMode="numeric"
                    value={newClient.operatorPaid}
                    onChange={(e) => setNewClient({ ...newClient, operatorPaid: e.target.value })}
                  />
                </div>
              </div>

              <div style={styles.label}>To‘lovlar (ruchnoy)</div>

              <div style={styles.grid2}>
                <input
                  style={styles.input}
                  placeholder="Boshlang'ich (plan)"
                  inputMode="numeric"
                  value={newClient.plan1}
                  onChange={(e) => setNewClient({ ...newClient, plan1: e.target.value })}
                />
                <input
                  style={styles.input}
                  placeholder="Boshlang'ich (paid)"
                  inputMode="numeric"
                  value={newClient.paid1}
                  onChange={(e) => setNewClient({ ...newClient, paid1: e.target.value })}
                />
              </div>

              <div style={styles.grid2}>
                <input
                  style={styles.input}
                  placeholder="2chi (plan)"
                  inputMode="numeric"
                  value={newClient.plan2}
                  onChange={(e) => setNewClient({ ...newClient, plan2: e.target.value })}
                />
                <input
                  style={styles.input}
                  placeholder="2chi (paid)"
                  inputMode="numeric"
                  value={newClient.paid2}
                  onChange={(e) => setNewClient({ ...newClient, paid2: e.target.value })}
                />
              </div>

              <div style={styles.grid2}>
                <input
                  style={styles.input}
                  placeholder="3chi (plan)"
                  inputMode="numeric"
                  value={newClient.plan3}
                  onChange={(e) => setNewClient({ ...newClient, plan3: e.target.value })}
                />
                <input
                  style={styles.input}
                  placeholder="3chi (paid)"
                  inputMode="numeric"
                  value={newClient.paid3}
                  onChange={(e) => setNewClient({ ...newClient, paid3: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button style={styles.button} type="submit">Saqlash</button>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowAddClient(false)}>
                  Bekor qilish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function makeEmptyClient(ownerLogin) {
  return {
    country: "",
    firstName: "",
    lastName: "",
    city: "",
    status: "Ijroda",
    owner: ownerLogin || "",
    phone: "",
    address: "",
    nationality: "UZ",
    passportNo: "",
    passportIssue: "",
    passportExpiry: "",
    currency: "$",
    contractTotal: 0,
    plan1: 0,
    plan2: 0,
    plan3: 0,
    paid1: 0,
    paid2: 0,
    paid3: 0,
    operatorPaid: 0,
  };
}

function KV({ k, v }) {
  return (
    <div style={styles.kvItem}>
      <div style={{ opacity: 0.7, fontSize: 11 }}>{k}</div>
      <div style={{ fontWeight: 800 }}>{v}</div>
    </div>
  );
}

/* ================= STYLES ================= */
const styles = {
  label: { fontSize: 12, opacity: 0.75, marginBottom: 6, marginLeft: 2 },

  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#0b1220",
    color: "#fff",
    fontFamily: "Arial",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    padding: 18,
    borderRadius: 14,
    background: "#111a2e",
    boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
  },
  sub: { opacity: 0.7, fontSize: 12, marginTop: 6 },
  form: { display: "grid", gap: 10, marginTop: 14 },
  input: {
    padding: 10,
    borderRadius: 8,
    border: "none",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
  },
  button: {
    padding: 10,
    borderRadius: 8,
    border: "none",
    background: "#22c55e",
    fontWeight: "bold",
    cursor: "pointer",
  },

  clientsPage: {
    minHeight: "100vh",
    padding: 16,
    background: "#0b1220",
    color: "#fff",
    fontFamily: "Arial",
  },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
    flexWrap: "wrap",
  },

  roleBadge: {
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    fontSize: 12,
  },

  infoLine: {
    marginBottom: 10,
    padding: 10,
    borderRadius: 10,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.10)",
    fontSize: 12,
  },

  addBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
  },
  backBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.2)",
    background: "transparent",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
  },

  logout: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.2)",
    background: "transparent",
    color: "#fff",
    cursor: "pointer",
  },

  tilesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 12,
    marginTop: 12,
  },

  countryTile: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
    color: "#fff",
    padding: 14,
    cursor: "pointer",
    textAlign: "left",
    minHeight: 120,
  },
  tileFlag: { position: "absolute", right: 10, bottom: -6, fontSize: 76, opacity: 0.18, pointerEvents: "none" },
  tileContent: { position: "relative", zIndex: 1 },
  tileTitle: { fontWeight: 900, fontSize: 18 },
  tileCount: { opacity: 0.75, fontSize: 12, marginTop: 6 },

  sumRow: { borderTop: "1px solid rgba(255,255,255,0.10)", paddingTop: 8 },
  sumLine: { fontSize: 12 },
  sumBadges: { marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" },

  clientCard: {
    padding: 12,
    borderRadius: 10,
    background: "#111a2e",
    marginBottom: 10,
    border: "1px solid rgba(255,255,255,0.06)",
  },
  clientCardRed: {
    border: "1px solid rgba(239,68,68,0.8)",
    boxShadow: "0 0 0 2px rgba(239,68,68,0.15) inset",
  },

  openBtn: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.16)",
    background: "rgba(255,255,255,0.06)",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
    height: 38,
  },

  detailCard: {
    padding: 14,
    borderRadius: 14,
    background: "#111a2e",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  kvGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 },
  kvItem: {
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
  },

  badgeGray: {
    padding: "4px 10px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    fontSize: 12,
  },
  badgeRed: {
    padding: "4px 10px",
    borderRadius: 999,
    background: "rgba(239,68,68,0.16)",
    border: "1px solid rgba(239,68,68,0.35)",
    fontSize: 12,
    color: "#fff",
  },
  badgeBlue: {
    padding: "4px 10px",
    borderRadius: 999,
    background: "rgba(59,130,246,0.18)",
    border: "1px solid rgba(59,130,246,0.35)",
    fontSize: 12,
    color: "#fff",
  },
  badgeGreen: {
    padding: "4px 10px",
    borderRadius: 999,
    background: "rgba(34,197,94,0.16)",
    border: "1px solid rgba(34,197,94,0.35)",
    fontSize: 12,
    color: "#fff",
  },

  editBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "#f59e0b",
    color: "#000",
    cursor: "pointer",
    fontWeight: "bold",
    height: 34,
  },
  deleteBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "#ef4444",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
    height: 34,
  },
  okBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "#22c55e",
    color: "#000",
    cursor: "pointer",
    fontWeight: "bold",
    height: 34,
  },
  badBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "#ef4444",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
    height: 34,
  },

  hr: { height: 1, background: "rgba(255,255,255,0.10)", margin: "12px 0" },

  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },

  modalBackdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.6)",
    display: "grid",
    placeItems: "center",
    padding: 16,
    zIndex: 50,
  },
  modal: {
    width: "100%",
    maxWidth: 720,
    background: "#111a2e",
    borderRadius: 14,
    padding: 14,
    boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
    border: "1px solid rgba(255,255,255,0.10)",
    maxHeight: "85vh",
    overflow: "auto",
  },
  modalTitle: { fontWeight: "bold", marginBottom: 10, fontSize: 16 },
  modalForm: { display: "grid", gap: 10 },
  cancelBtn: {
    padding: 10,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.2)",
    background: "transparent",
    color: "#fff",
    cursor: "pointer",
  },
};
