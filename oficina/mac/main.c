// Oficina de agentes: ventana nativa de macOS con un WKWebView. Sin SDK de Apple:
// AppKit y WebKit se cargan en tiempo de ejecucion y se llaman por el runtime de Objective-C.
// Si algo falta en un macOS viejo, abre el mismo .html en el navegador.
// El compilador no trae los encabezados de Apple: se declara a mano lo poco que se usa
typedef __SIZE_TYPE__ size_t;
typedef __UINT32_TYPE__ uint32_t;
extern int snprintf(char *, size_t, const char *, ...);
extern char *strrchr(const char *, int);
extern int execl(const char *, const char *, ...);
extern void *dlopen(const char *, int);
extern void *dlsym(void *, const char *);
extern int _NSGetExecutablePath(char *, uint32_t *);
#define RTLD_NOW 2
#define RTLD_GLOBAL 8

typedef void *id;
typedef struct { double x, y, w, h; } Rect;
typedef struct { double w, h; } Size;

static id (*cls)(const char *);
static id (*sel)(const char *);
static void *msg;
#define M(T, ...) ((T(*)(id, id, ##__VA_ARGS__))msg)
#define ENV0(o, s) M(id)(o, sel(s))
#define ENV1(o, s, a) M(id, id)(o, sel(s), (id)(a))

static id str(const char *s) { return M(id, const char *)(cls("NSString"), sel("stringWithUTF8String:"), s); }

static int abrir_en_navegador(const char *html) { execl("/usr/bin/open", "open", html, (char *)0); return 1; }

// Los enlaces "Abrir sesion" piden ventana nueva: se mandan al navegador, solo si son https
static void afuera(id accion) {
  id url = ENV0(ENV0(accion, "request"), "URL"), esquema = url ? ENV0(url, "scheme") : 0;
  if (esquema && M(signed char, id)(esquema, sel("isEqualToString:"), str("https")))
    M(signed char, id)(ENV0(cls("NSWorkspace"), "sharedWorkspace"), sel("openURL:"), url);
}
static id nueva_ventana(id yo, id cmd, id vista, id config, id accion, id rasgos) { (void)yo; (void)cmd; (void)vista; (void)config; (void)rasgos; afuera(accion); return 0; }
static signed char terminar(id yo, id cmd, id app) { (void)yo; (void)cmd; (void)app; return 1; }

static void opcion(id menu, const char *t, const char *accion, const char *tecla) {
  M(id, id, id, id)(menu, sel("addItemWithTitle:action:keyEquivalent:"), str(t), accion ? sel(accion) : 0, str(tecla));
}
static id submenu(id barra, const char *t) {
  id it = ENV0(ENV0(cls("NSMenuItem"), "alloc"), "init"), m = ENV1(ENV0(cls("NSMenu"), "alloc"), "initWithTitle:", str(t));
  ENV1(barra, "addItem:", it); ENV1(it, "setSubmenu:", m); return m;
}

int main(void) {
  char exe[2048], html[2200]; uint32_t n = sizeof exe;
  if (_NSGetExecutablePath(exe, &n)) return 1;
  for (int i = 0; i < 2; i++) { char *b = strrchr(exe, '/'); if (!b) return 1; *b = 0; }   // .../Contents
  snprintf(html, sizeof html, "%s/Resources/oficina.html", exe);

  void *o = dlopen("/usr/lib/libobjc.A.dylib", RTLD_NOW | RTLD_GLOBAL);
  void *ak = dlopen("/System/Library/Frameworks/AppKit.framework/AppKit", RTLD_NOW | RTLD_GLOBAL);
  void *wk = dlopen("/System/Library/Frameworks/WebKit.framework/WebKit", RTLD_NOW | RTLD_GLOBAL);
  if (!o || !ak || !wk) return abrir_en_navegador(html);
  cls = (id(*)(const char *))dlsym(o, "objc_getClass"); sel = (id(*)(const char *))dlsym(o, "sel_registerName"); msg = dlsym(o, "objc_msgSend");
  id (*crear)(id, const char *, size_t) = (id(*)(id, const char *, size_t))dlsym(o, "objc_allocateClassPair");
  signed char (*metodo)(id, id, void *, const char *) = (signed char (*)(id, id, void *, const char *))dlsym(o, "class_addMethod");
  void (*registrar)(id) = (void (*)(id))dlsym(o, "objc_registerClassPair");
  if (!cls || !sel || !msg || !crear || !metodo || !registrar || !cls("WKWebView")) return abrir_en_navegador(html);

  ENV0(ENV0(cls("NSAutoreleasePool"), "alloc"), "init");
  id app = ENV0(cls("NSApplication"), "sharedApplication");
  M(signed char, long)(app, sel("setActivationPolicy:"), 0);

  id C = crear(cls("NSObject"), "OficinaDelegado", 0);
  metodo(C, sel("webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:"), (void *)nueva_ventana, "@@:@@@@");
  metodo(C, sel("applicationShouldTerminateAfterLastWindowClosed:"), (void *)terminar, "c@:@");
  registrar(C);
  id del = ENV0(ENV0(C, "alloc"), "init"); ENV1(app, "setDelegate:", del);

  id barra = ENV0(ENV0(cls("NSMenu"), "alloc"), "init"), m = submenu(barra, "Oficina");
  opcion(m, "Ocultar Oficina", "hide:", "h"); opcion(m, "Salir de Oficina", "terminate:", "q");
  m = submenu(barra, "Edición"); opcion(m, "Copiar", "copy:", "c"); opcion(m, "Seleccionar todo", "selectAll:", "a");
  m = submenu(barra, "Ventana"); opcion(m, "Minimizar", "performMiniaturize:", "m"); opcion(m, "Pantalla completa", "toggleFullScreen:", "f"); opcion(m, "Cerrar", "performClose:", "w");
  ENV1(app, "setMainMenu:", barra);

  Rect r = {0, 0, 1180, 760};
  id v = M(id, Rect, unsigned long, unsigned long, signed char)(ENV0(cls("NSWindow"), "alloc"), sel("initWithContentRect:styleMask:backing:defer:"), r, 15, 2, 0);   // titulo, cerrar, minimizar, redimensionar
  ENV1(v, "setTitle:", str("Oficina de agentes"));
  M(void, signed char)(v, sel("setReleasedWhenClosed:"), 0);
  M(void, Size)(v, sel("setContentMinSize:"), (Size){380, 480});
  M(void, unsigned long)(v, sel("setCollectionBehavior:"), 1 << 7);
  id conf = ENV0(ENV0(cls("WKWebViewConfiguration"), "alloc"), "init");
  id web = M(id, Rect, id)(ENV0(cls("WKWebView"), "alloc"), sel("initWithFrame:configuration:"), r, conf);
  ENV1(web, "setUIDelegate:", del); ENV1(v, "setContentView:", web);

  id texto = M(id, id, unsigned long, id)(cls("NSString"), sel("stringWithContentsOfFile:encoding:error:"), str(html), 4, 0);
  if (!texto) return abrir_en_navegador(html);
  id base = ENV1(cls("NSURL"), "URLWithString:", str("https://oficina.invalid/"));                       // origen fijo: conserva lo guardado
  M(id, id, id)(web, sel("loadHTMLString:baseURL:"), texto, base);

  ENV0(v, "center"); ENV1(v, "setFrameAutosaveName:", str("oficina"));
  ENV1(v, "makeKeyAndOrderFront:", 0); M(void, signed char)(app, sel("activateIgnoringOtherApps:"), 1);
  ENV0(app, "run"); return 0;
}
