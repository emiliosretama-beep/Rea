// Dónde se guardan los modelos: en la cuenta de Claude de la persona (base privada
// `data/users/<id>`) o, si esa vista no la ofrece, en este navegador.
const LOCAL = "era3d:modelos";
const leeLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL)) || {};
  } catch {
    return {};
  }
};
const escribeLocal = (t) => {
  try {
    localStorage.setItem(LOCAL, JSON.stringify(t));
    return true;
  } catch {
    return false;
  }
};

export async function abreAlmacen() {
  const [db, user] = window.claude?.use
    ? await Promise.all([window.claude.use("db").catch(() => null), window.claude.use("user").catch(() => null)])
    : [null, null];
  const id = db && user ? await user.id().catch(() => null) : null;
  if (!id) {
    return {
      donde: "Se guardan solo en este navegador. Descarga un respaldo de lo que te importe.",
      lista: async () => Object.values(leeLocal()).sort((a, b) => b.mod - a.mod),
      guarda: async (m) => {
        const t = leeLocal();
        t[m.id] = m;
        if (!escribeLocal(t)) throw new Error("No queda espacio en este navegador.");
      },
      borra: async (i) => {
        const t = leeLocal();
        delete t[i];
        escribeLocal(t);
      },
    };
  }
  const base = `data/users/${id}`;
  let cola = Promise.resolve(); // una escritura a la vez
  const turno = (f) => (cola = cola.then(f, f));
  const nube = {
    donde: "Se guardan en tu cuenta: los ves igual en tu iPhone y en tu iPad.",
    lista: async () => {
      const s = await db.collection(base).orderBy("mod", "desc").limit(100).get();
      return s.docs.filter((d) => d.id.startsWith("m-")).map((d) => ({ ...d.data(), id: d.id }));
    },
    guarda: ({ id: i, ...m }) => turno(() => db.doc(`${base}/${i}`).set(m)),
    borra: (i) => turno(() => db.doc(`${base}/${i}`).delete()),
  };
  // Lo que se hizo sin sesión en este navegador pasa a la cuenta una sola vez
  const antes = leeLocal();
  if (Object.keys(antes).length) {
    try {
      for (const m of Object.values(antes)) await nube.guarda(m);
      localStorage.removeItem(LOCAL);
    } catch {
      /* se intenta la próxima vez */
    }
  }
  return nube;
}
