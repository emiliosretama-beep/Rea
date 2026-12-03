// Visor simulado de claude.ai para probar Jarvis sin publicarlo.
// Imita lo que promete el contrato de las capabilities (sample, db, user,
// dictation, mcp y permissions) tal como lo leímos en sus definiciones de tipos. NO es la
// plataforma real: sirve para comprobar la lógica de la página, no a Claude.
//
// Se inyecta antes que los scripts de la página. La configuración va en
// window.__JARVIS_FAKE__ = { sample, tools, db, user, dictation, ... }.
(() => {
  const config = {
    sample: true,
    tools: true,
    db: true,
    user: true,
    dictation: false,
    useMs: 30,
    thinkMs: 500,
    chunkMs: 45,
    dbMs: 40,
    dbFail: "",
    // mcp: false, o { perms: { "<conector>": "granted" | "prompt" | "denied" },
    // consent: lo que contesta Emilio cuando se le pregunta ("granted" o
    // "denied"), watchMs: cada cuánto se refresca una vigilancia, playing:
    // lo que suena en Spotify }. Las pruebas cambian window.__fakeMcp.
    mcp: false,
    // images: la vista deja mandar fotos (sample.limits().images).
    // downloads: la vista deja guardar archivos (window.__fakeDownloads).
    images: true,
    downloads: true,
    ...window.__JARVIS_FAKE__,
  };
  const calls = (window.__fakeCalls = { sample: [], dictation: [] });
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // ---------- sample ----------

  const LONG_ANSWER = [
    "Claro. Para mover al jugador con el dedo usa **eventos de puntero**, que sirven igual en iPhone y en escritorio:",
    "",
    "1. Guarda dónde empezó el toque.",
    "2. En cada movimiento calcula la diferencia:",
    "   ```js",
    '   canvas.addEventListener("pointermove", (event) => {',
    "     const dx = event.clientX - start.x; // puede ser negativo si arrastra a la izquierda",
    "     player.x += dx * 0.5;",
    "   });",
    "   ```",
    "3. Suelta el control en `pointerup`.",
    "",
    "Prueba en tu iPhone que el juego no haga scroll: pon `touch-action: none` en el canvas.",
  ].join("\n");

  const TABLE_ANSWER = [
    "Te dejo la comparación:",
    "",
    "| Opción | Ventaja | Contra |",
    "|---|---|---|",
    "| Canvas 2D | Simple y ligero | Sin 3D |",
    "| WebGL | Muy rápido | Más difícil |",
    "",
    "Para tu caso empezaría con **Canvas 2D**.",
  ].join("\n");

  // Guion del modelo simulado: qué acción toma según el último mensaje.
  // `marker` es la orden de texto que usa cuando no hay herramientas.
  const SCRIPTED_ACTIONS = [
    // Las del centro de mando van antes que «anota …», que es más general.
    {
      match: /^anota la idea\s+(.+)$/i,
      tool: "anotar_idea",
      args: (found) => ({ texto: found[1] }),
      marker: (found) => `[[idea: ${found[1]}]]`,
      done: (found) => `Anotada la idea: ${found[1]}.`,
    },
    {
      match: /^el siguiente paso del proyecto (\d+) es\s+(.+)$/i,
      tool: "actualizar_proyecto",
      args: (found) => ({ numero: Number(found[1]), siguiente: found[2] }),
      marker: (found) => `[[siguiente: ${found[1]} | ${found[2]}]]`,
      done: () => "Listo, actualicé el siguiente paso.",
    },
    {
      match: /^(?:anota|agrega)\s*:?\s+(.+)$/i,
      tool: "crear_tarea",
      args: (found) => ({ texto: found[1] }),
      marker: (found) => `[[tarea: ${found[1]}]]`,
      done: (found) => `Listo, Emilio. Anoté **${found[1]}** en tus tareas.`,
    },
    {
      match: /^recuerda(?:\s+que)?\s+(.+)$/i,
      tool: "recordar",
      args: (found) => ({ dato: found[1] }),
      marker: (found) => `[[recuerda: ${found[1]}]]`,
      done: () => "Guardado. Lo voy a tener presente.",
    },
    {
      match: /^borra la tarea (\d+)/i,
      tool: "borrar_tarea",
      args: (found) => ({ numero: Number(found[1]) }),
      marker: (found) => `[[borrar: ${found[1]}]]`,
      done: () => "Borrada.",
    },
    {
      match: /^ya hice la tarea (\d+)/i,
      tool: "completar_tarea",
      args: (found) => ({ numero: Number(found[1]) }),
      marker: (found) => `[[hecha: ${found[1]}]]`,
      done: () => "Marcada como hecha. Bien ahí.",
    },
    {
      match: /^olvida el recuerdo (\d+)/i,
      tool: "olvidar",
      args: (found) => ({ numero: Number(found[1]) }),
      marker: (found) => `[[olvida: ${found[1]}]]`,
      done: () => "Olvidado.",
    },
  ];

  // Palabras que hacen fallar la llamada con un código concreto.
  const SCRIPTED_FAILURES = [
    [/\bfalla\b/i, "upstream_error"],
    [/\blímite\b/i, "rate_limited"],
  ];

  function reject(code, message, text) {
    return { code, message, ...(text !== undefined && { text }) };
  }

  function checkCall(input, options) {
    const turns =
      typeof input === "string" ? [{ role: "user", content: input }] : input;
    if (!Array.isArray(turns) || turns.length === 0)
      throw reject("invalid_request", "input");
    if (turns[0].role !== "user" || turns.at(-1).role !== "user")
      throw reject("invalid_request", "turns must start and end on user");
    if (turns.some((turn) => typeof turn.content !== "string" || !turn.content))
      throw reject("invalid_request", "empty turn");
    if (options.signal && !(options.signal instanceof AbortSignal))
      throw reject("invalid_request", "signal");
    if (options.tools && options.cache !== undefined && options.cache !== false)
      throw reject("invalid_request", "cache with tools");
    if (options.tools && !config.tools)
      throw reject("tools_unavailable", "no tools here");
    if (options.images && [].concat(options.images).some((blob) => !(blob instanceof Blob)))
      throw reject("invalid_request", "images must be Blobs");
    return turns;
  }

  // Respuesta de solo texto, según lo que se pida.
  function plainReply(last, instructions, images = 0) {
    if (images)
      return [
        `# Ejercicio de la foto`,
        "",
        `Veo ${images === 1 ? "tu foto" : `tus ${images} fotos`}: es una suma de fracciones con distinto denominador.`,
        "",
        "1. Busca el mínimo común múltiplo de los denominadores: **6**.",
        "2. Convierte cada fracción: 1/2 = 3/6 y 1/3 = 2/6.",
        "3. Suma los numeradores: 3/6 + 2/6 = **5/6**.",
        "",
        "Si quieres guardarlo, toca «PDF» debajo de esta respuesta.",
      ].join("\n");
    if (/c[oó]digo/i.test(last)) return LONG_ANSWER;
    if (/tabla/i.test(last)) return TABLE_ANSWER;
    if (/pendientes/i.test(last)) {
      const tasks =
        instructions.split("Tareas de Emilio:\n")[1]?.split("\n\n")[0] ?? "";
      return `Esto es lo que veo en tu lista:\n\n${tasks}`;
    }
    const mode = instructions.match(/Modo actual: (\S+)/)?.[1] ?? "?";
    return `Respuesta simulada en modo ${mode}. Dijiste: «${last.slice(0, 80)}».`;
  }

  // Ejecuta la acción con la herramienta si la hay; si no, escribe el marcador
  // (cuando las instrucciones lo explican). Devuelve el resultado o null.
  async function runAction(action, found, { options, instructions, emit }) {
    const tool = options.tools?.find((item) => item.name === action.tool);
    if (tool) {
      const context = {
        signal: options.signal ?? new AbortController().signal,
      };
      try {
        return String(await tool.execute(action.args(found), context));
      } catch (error) {
        return `Error: ${error.message}`;
      }
    }
    if (!instructions.includes("[[tarea:")) return null;
    await emit(`${action.marker(found)}\n`);
    return "ok";
  }

  async function sample(input, options = {}) {
    const turns = checkCall(input, options);
    const instructions = turns[0].content;
    const last = turns.at(-1).content;
    const images = options.images ? [].concat(options.images).length : 0;
    if (images && !config.images) throw reject("images_unavailable", "no images here");
    calls.sample.push({
      turns,
      modelTier: options.modelTier,
      tools: options.tools?.map((tool) => tool.name) ?? null,
      cache: options.cache,
      images,
      imageTypes: options.images ? [].concat(options.images).map((blob) => blob.type) : [],
    });

    let text = "";
    const stopped = () => reject("cancelled", "aborted", text || undefined);
    async function emit(piece) {
      for (let i = 0; i < piece.length; i += 14) {
        if (options.signal?.aborted) throw stopped();
        const delta = piece.slice(i, i + 14);
        text += delta;
        options.onText?.({ text, delta });
        await wait(config.chunkMs);
      }
    }

    await wait(config.thinkMs);
    if (options.signal?.aborted) throw stopped();
    for (const [pattern, code] of SCRIPTED_FAILURES)
      if (pattern.test(last)) throw reject(code, "scripted failure");
    if (/\bprohibido\b/i.test(last)) {
      await emit("Empiezo a contestar y me detengo");
      throw reject("refused", "declined");
    }

    const action = SCRIPTED_ACTIONS.find((item) => item.match.test(last));
    if (action) {
      const found = last.match(action.match);
      const result = await runAction(action, found, {
        options,
        instructions,
        emit,
      });
      if (result === null) await emit("Aquí no puedo anotar nada.");
      else if (result.startsWith("Error")) await emit(`No pude: ${result}`);
      else await emit(action.done(found));
    } else await emit(plainReply(last, instructions, images));

    return {
      text,
      truncated: false,
      modelTierApplied: options.modelTier ?? "default",
    };
  }
  sample.limits = async () => ({
    maxPromptBytes: 262144,
    ...(config.tools && { tools: { maxCount: 16 } }),
    ...(config.images && {
      images: {
        maxCount: 4,
        maxInputBytes: 20 * 1024 * 1024,
        mediaTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
      },
    }),
  });

  // ---------- downloads (guarda lo recibido para revisarlo) ----------

  function makeDownloads() {
    const saved = (window.__fakeDownloads = []);
    return Object.freeze({
      async save({ filename, data }) {
        await wait(config.useMs);
        const bytes = new Uint8Array(await new Blob([data]).arrayBuffer());
        let text = "";
        for (const byte of bytes) text += String.fromCharCode(byte);
        saved.push({ filename, size: bytes.length, text });
        return { status: "saved" };
      },
    });
  }

  // ---------- db (documentos en memoria, guardados en localStorage) ----------

  const DB_KEY = "__fake_claude_db__";
  const SEGMENT = /^[A-Za-z0-9_\-.~:@+]+$/;

  // Misma gramática que la capability: pares = documento, impares = colección.
  function checkPath(path, parity) {
    const parts = String(path).split("/");
    for (const part of parts)
      if (!SEGMENT.test(part) || part === "." || part === "..")
        throw new TypeError(`db: segmento inválido en "${path}"`);
    if (parts.length % 2 !== parity)
      throw new TypeError(`db: "${path}" tiene ${parts.length} segmentos`);
  }

  function loadDocs() {
    try {
      return JSON.parse(localStorage.getItem(DB_KEY) ?? "{}");
    } catch {
      return {};
    }
  }

  function makeDb() {
    const docs = loadDocs();
    const listeners = new Set();
    const meta = { fromCache: false, hasPendingWrites: false };
    let minted = 0;

    const docSnap = (path) => {
      const data = docs[path];
      return {
        id: path.split("/").at(-1),
        exists: data !== undefined,
        data: () => (data === undefined ? undefined : structuredClone(data)),
        metadata: meta,
      };
    };
    function collectionSnap(path) {
      const prefix = `${path}/`;
      const list = Object.keys(docs)
        .filter(
          (key) =>
            key.startsWith(prefix) && !key.slice(prefix.length).includes("/"),
        )
        .sort()
        .map(docSnap);
      return {
        docs: list,
        size: list.length,
        empty: !list.length,
        docChanges: () => [],
        metadata: meta,
      };
    }
    // El cambio propio se ve enseguida en los listeners, antes de confirmarse.
    async function write(path, change) {
      if (config.dbFail) throw { code: config.dbFail, message: "fake failure" };
      change();
      localStorage.setItem(DB_KEY, JSON.stringify(docs));
      const parent = path.split("/").slice(0, -1).join("/");
      for (const listener of listeners)
        if (listener.path === parent)
          queueMicrotask(() => listener.next(collectionSnap(parent)));
      await wait(config.dbMs);
    }
    function docRef(path) {
      checkPath(path, 0);
      return {
        id: path.split("/").at(-1),
        path,
        get: async () => docSnap(path),
        set(data) {
          if (!data || typeof data !== "object" || Array.isArray(data))
            return Promise.reject({
              code: "invalid_argument",
              message: "body",
            });
          return write(path, () => {
            docs[path] = structuredClone(data);
          });
        },
        update(data) {
          if (docs[path] === undefined)
            return Promise.reject({
              code: "invalid_argument",
              message: "missing doc",
            });
          return write(path, () => {
            docs[path] = { ...docs[path], ...structuredClone(data) };
          });
        },
        delete: () =>
          write(path, () => {
            delete docs[path];
          }),
        collection: (sub) => collectionRef(`${path}/${sub}`),
      };
    }
    function collectionRef(path) {
      checkPath(path, 1);
      const mint = () =>
        `f${Date.now().toString(36)}${(minted++).toString(36)}`;
      return {
        path,
        doc: (id) => docRef(`${path}/${id ?? mint()}`),
        get: async () => collectionSnap(path),
        onSnapshot(next) {
          const listener = { path, next };
          listeners.add(listener);
          setTimeout(
            () => listeners.has(listener) && next(collectionSnap(path)),
            config.dbMs,
          );
          return () => listeners.delete(listener);
        },
      };
    }
    return { doc: docRef, collection: collectionRef };
  }

  // ---------- user ----------

  const user = {
    id: async () => "u_fake1",
    isOwner: async () => true,
    canEdit: async () => true,
    can: async () => true,
  };

  // ---------- dictation ----------

  function makeDictation() {
    let state = "idle";
    let timers = [];
    const handlers = { partial: new Set(), final: new Set(), state: new Set() };
    const on = (set) => (handler) => {
      set.add(handler);
      return () => set.delete(handler);
    };
    const tell = (set, event) => {
      for (const handler of set) handler(event);
    };
    const setState = (next, reason) => {
      state = next;
      tell(handlers.state, { state: next, ...(reason && { reason }) });
    };
    // Simula a alguien diciendo "anota comprar cartulina".
    function listen() {
      setState("listening");
      let partial = "";
      ["anota", " comprar", " cartulina"].forEach((word, i) =>
        timers.push(
          setTimeout(
            () => {
              partial += word;
              tell(handlers.partial, { text: partial });
            },
            150 * (i + 1),
          ),
        ),
      );
      timers.push(
        setTimeout(() => {
          tell(handlers.partial, { text: "" });
          tell(handlers.final, { text: " anota comprar cartulina" });
        }, 700),
      );
    }
    // Las pruebas dictan más frases con window.__fakeDictate(" texto").
    window.__fakeDictate = (text) => {
      if (state !== "listening") return false;
      tell(handlers.final, { text });
      return true;
    };
    return {
      start(options) {
        calls.dictation.push(options ?? null);
        if (state !== "idle") return Promise.resolve();
        setState("starting");
        return wait(120).then(listen);
      },
      stop() {
        timers.forEach(clearTimeout);
        timers = [];
        if (state === "idle") return Promise.resolve();
        setState("finishing");
        return wait(60).then(() => setState("idle", "stopped"));
      },
      active: () => state !== "idle",
      onPartial: on(handlers.partial),
      onFinal: on(handlers.final),
      onState: on(handlers.state),
    };
  }

  // ---------- mcp y permissions ----------

  // Sesiones de Claude Code como las devuelve list_sessions (forma real,
  // datos inventados). Las pruebas cambian su status_bucket para simular
  // que una termina.
  function fakeSessions() {
    return [
      {
        id: "session_01FakeRally",
        title: "Born to Rally: derrape",
        status_bucket: "SESSION_STATUS_BUCKET_WORKING",
        post_turn_summary: { recent_action: "Ajustando el agarre en tierra" },
        updated_at: "2026-12-02T11:00:00Z",
      },
      {
        id: "session_01FakeStudio",
        title: "ERA Studio: Inspector en iPad",
        status_bucket: "SESSION_STATUS_BUCKET_COMPLETED",
        updated_at: "2026-12-02T10:00:00Z",
      },
    ];
  }

  function makeMcp() {
    const state = (window.__fakeMcp = {
      perms: { ...(config.mcp.perms ?? {}) },
      consent: config.mcp.consent ?? "granted",
      sessions: fakeSessions(),
      playing:
        config.mcp.playing === undefined
          ? {
              // Forma vista en el iPhone (los datos son inventados).
              currently_playing_entity: {
                uri: "spotify:track:fake123",
                entity_type: "track",
                name: "Canción de prueba",
                creators: [{ name: "Artista Uno", uri: "spotify:artist:fakeA1" }],
              },
            }
          : config.mcp.playing,
      saved: [],
      calls: [],
      requested: [],
      watches: 0,
      // Errores a devolver, en orden, por "<conector>/<herramienta>":
      // window.__fakeMcp.fail["Spotify/get_currently_playing"] = [{ code, retryable }]
      fail: {},
    });
    const TOOLS = {
      "Claude Code Remote": ["list_sessions"],
      Spotify: ["get_currently_playing", "save_to_library", "search"],
    };
    const fail = (code, message = code) => Promise.reject({ code, message });
    const result = (payload) => ({
      content: [{ type: "text", text: JSON.stringify(payload) }],
      payload,
    });
    function run(server, tool, input) {
      if (server === "Claude Code Remote" && tool === "list_sessions")
        return result({ ccr: { data: state.sessions.map((s) => ({ ...s })) } });
      if (server === "Spotify" && tool === "get_currently_playing")
        return state.playing === null
          ? { content: [{ type: "text", text: "No active playback" }], payload: "No active playback" }
          : result(state.playing);
      // Búsqueda: dos canciones inventadas con lo buscado en el nombre; con
      // «zzz», nada.
      if (server === "Spotify" && tool === "search")
        return result({
          entities: /zzz/.test(input.prompt)
            ? []
            : [1, 2].map((n) => ({
                uri: `spotify:track:fakeT${n}`,
                entity_type: "MUSIC",
                name: `${input.prompt} ${n}`,
                creators: [{ name: "Artista Uno", uri: "spotify:artist:fakeA1" }],
                url: `https://open.spotify.com/track/fakeT${n}?go=1`,
                parent: { uri: "spotify:album:fakeAl", entity_type: "COLLECTION", name: "Álbum de prueba" },
              })),
        });
      if (server === "Spotify" && tool === "save_to_library") {
        state.saved.push(input.uri);
        return result({ success: true });
      }
      return null;
    }
    // callTool pregunta si el permiso está en "prompt"; una vigilancia no.
    async function callTool(server, tool, input = {}) {
      await wait(config.useMs);
      state.calls.push({ server, tool, input });
      const queued = state.fail[`${server}/${tool}`]?.shift();
      if (queued) return Promise.reject({ message: queued.code, ...queued });
      if (!TOOLS[server]?.includes(tool)) return fail("not_in_manifest");
      if (state.perms[server] === "prompt") state.perms[server] = state.consent;
      if (state.perms[server] !== "granted") return fail("not_in_manifest");
      return run(server, tool, input) ?? fail("tool_error");
    }
    function watchTool(server, tool, input, handler, options = {}) {
      let alive = true;
      state.watches += 1;
      const deliver = () => {
        if (!alive) return;
        if (state.perms[server] !== "granted")
          return handler({ type: "error", error: { code: "approval_required", message: "x" } });
        handler({ type: "data", result: run(server, tool, input) });
      };
      queueMicrotask(deliver);
      const timer = setInterval(deliver, config.mcp.watchMs ?? options.refetchInterval ?? 30000);
      return () => {
        if (!alive) return;
        alive = false;
        state.watches -= 1;
        clearInterval(timer);
      };
    }
    async function listTools(server) {
      const names = server ? [server] : Object.keys(TOOLS);
      return {
        servers: names
          .filter((name) => TOOLS[name])
          .map((name) => ({
            server: name,
            authStatus: state.perms[name] === "granted" ? "connected" : "unknown",
            tools: TOOLS[name].map((tool) => ({ name: tool, description: "" })),
          })),
      };
    }
    return Object.freeze({ callTool, watchTool, listTools });
  }

  function makePermissions() {
    return Object.freeze({
      async state(name) {
        if (!name) return {};
        const server = name.startsWith("mcp:") ? name.slice(4) : "";
        return window.__fakeMcp?.perms[server] ?? "unavailable";
      },
      // Como el real: pregunta solo lo que está en "prompt" y contesta con
      // el estado que quedó.
      async request(names = []) {
        const fake = window.__fakeMcp;
        return Object.fromEntries(
          names.map((name) => {
            const server = name.startsWith("mcp:") ? name.slice(4) : "";
            if (!fake?.perms[server]) return [name, "unavailable"];
            if (fake.perms[server] === "prompt") {
              fake.requested.push(name);
              fake.perms[server] = fake.consent;
            }
            return [name, fake.perms[server]];
          }),
        );
      },
      async manage() {
        window.__fakeMcp.managed = (window.__fakeMcp.managed ?? 0) + 1;
      },
    });
  }

  const capabilities = {
    sample: config.sample ? sample : null,
    db: config.db ? makeDb() : null,
    user: config.user ? user : null,
    dictation: config.dictation ? makeDictation() : null,
    mcp: config.mcp ? makeMcp() : null,
    permissions: makePermissions(),
    downloads: config.downloads ? makeDownloads() : null,
  };

  window.claude = {
    use: (name) => wait(config.useMs).then(() => capabilities[name] ?? null),
  };
})();
