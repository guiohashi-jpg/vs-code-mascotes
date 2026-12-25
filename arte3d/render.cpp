// Renderizador 3D dos gatos: pele por ray marching, pelo fio a fio, olhos molhados, luz principal + preenchimento + contraluz.
// uso: render <pasta> <gato> <pose> <quadros> [gorro 0/1/2] [escala px por célula] [só este quadro]
// gorro 0 = só o gato, 1 = gato de gorro, 2 = três camadas separadas para os programas: gato, sombra no chão e gorro
#include "cabeca.h"
#include <omp.h>
static const int SS = 3; static float PX = 6; static const float X0 = -27, X1 = 27, Y0 = -6, Y1 = 48;
static const float PIT = 9 * PI / 180; static const float cP = cosf(PIT), sP = sinf(PIT);
static const V EYE = {0, sP, cP}, UP = {0, cP, -sP};
static const V KEY = norm(v3(-0.55f, 0.80f, 0.62f)), RIM = norm(v3(0.75f, 0.55f, -0.62f)), RIM2 = norm(v3(-0.8f, 0.35f, -0.6f));
static const V CKEY = {2.62f, 2.50f, 2.30f}, CRIM = {1.5f, 1.55f, 1.75f}, SKY = {0.56f, 0.62f, 0.74f}, GND = {0.34f, 0.27f, 0.22f};
struct Rng { uint32_t s; float operator()() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s & 0xffffff) / 16777216.f; } };

struct Scene {
  Cat c; Rosto R; int W, Hh; vector<V> col; vector<float> z, a; vector<uint8_t> mat; bool hat = false; Frame hf; // hf = base do gorro
  vector<V> hatC; vector<float> hatR; // miolo do gorro: cadeia de cones até o pompom
  Scene(Cat k, bool h) : c(k) { W = (int)((X1 - X0) * PX) * SS; Hh = (int)((Y1 - Y0) * PX) * SS; col.assign(W * Hh, V{0, 0, 0}); z.assign(W * Hh, -1e9f); a.assign(W * Hh, 0); mat.assign(W * Hh, 0); R = headParts(c); hat = h; if (h) makeHat(); }
  float sx(V p) const { return (p.x - X0) * PX * SS; } float sy(V p) const { return (Y1 - dot(p, UP)) * PX * SS; } float sz(V p) const { return dot(p, EYE); }
  void makeHat() {
    const Frame &H = c.H; hf = H; hf.o = H.out(v3(0, 3.1f, -0.5f)); V tilt = norm(H.dirOut(v3(0.16f, 1, -0.12f))); hf.y = tilt; hf.x = norm(H.x - tilt * dot(H.x, tilt)); hf.z = cross(hf.x, hf.y);
    hatC = {hf.out(v3(0, 0.6f, 0)), hf.out(v3(0.2f, 3.6f, -0.2f)), hf.out(v3(1.6f, 6.4f, 0)), hf.out(v3(4.2f, 7.6f, 0.5f)), hf.out(v3(6.4f, 6.2f, 1.2f))}; hatR = {4.1f, 3.2f, 2.1f, 1.25f, 0.7f};
  }
  float hatD(V p) const { float d = 1e9f, t; for (size_t i = 0; i + 1 < hatC.size(); i++) d = smin(d, cone(p, hatC[i], hatC[i + 1], hatR[i], hatR[i + 1], t), 0.8f); V q = hf.in(p); return max(d, -q.y - 0.2f); }
  float trim(V p) const { V q = hf.in(p); q.y -= 0.35f; float r = hypotf(q.x / 1.06f, q.z) - 4.05f; return hypotf(r, q.y * 0.8f) - 0.85f; }
  static float pd(const Prim &q, V p, float &t) { if (q.kind == 0) return cone(p, q.a, q.b, q.ra, q.rb, t); t = 0; return ell(q.f.in(p), q.r); }
  float body(V p) const { float d = 1e9f, t; for (const Prim &q : c.P) { float e = pd(q, p, t); d = d > 1e8f ? e : smin(d, e, q.k); } return d; }
  float skin(V p, int *id = nullptr) const { float d = body(p), e = min(earD(R.ear[0], p), earD(R.ear[1], p)) * c.H.s; if (id) *id = e < d ? 1 : 0; d = smin(d, e, 0.7f); return d; }
  float solid(V p) const { float d = skin(p); if (hat) d = min(d, min(hatD(p), trim(p))); return d; }
  V grad(V p) const { const float h = 0.04f; float a = skin(p + v3(h, -h, -h)), b = skin(p + v3(-h, -h, h)), d = skin(p + v3(-h, h, -h)), e = skin(p + v3(h, h, h)); return norm(v3(a - b - d + e, -a - b + d + e, -a + b - d + e)); }
  template <class F> static V gradOf(F f, V p) { const float h = 0.03f; return norm(v3(f(p + v3(h, 0, 0)) - f(p - v3(h, 0, 0)), f(p + v3(0, h, 0)) - f(p - v3(0, h, 0)), f(p + v3(0, 0, h)) - f(p - v3(0, 0, h)))); }
  float shadow(V p, V n, V l, float soft = 7) const { float t = 0.9f, r = 1; V o = p + n * 0.7f; for (int i = 0; i < 12 && t < 22; i++) { float h = solid(o + l * t); r = min(r, 0.5f + 0.5f * h / (t / soft + 0.25f)); if (r < 0) return 0; t += cl(h, 0.5f, 3); } r = cl(r); return r * r * (3 - 2 * r); }
  float ao(V p, V n) const { float o = 0, w = 1; for (int i = 1; i <= 4; i++) { float h = 0.75f * i * i * 0.55f + 0.3f; o += w * max(0.f, h - solid(p + n * h)) / h; w *= 0.62f; } float g = p.y > 0 || !c.shadow ? 0 : 0; (void)g; float gr = c.shadow ? mix(0.55f, 1.f, ss(-0.2f, 5.5f, p.y + n.y * 2 + 1.0f)) : 1; return cl(1 - 0.62f * o) * gr; }
  // cor, tamanho e direção do pelo num ponto da pele
  struct Fur { V c, flow; float len; float head; };
  Fur fur(V p, V n, float j) const {
    float sw = 0, fl = 0, hd = 0, mn = 1e9f; V col{0, 0, 0}, fw{0, 0, 0}; float ds[96], ts[96]; int N = (int)c.P.size(); for (int i = 0; i < N; i++) { ds[i] = pd(c.P[i], p, ts[i]); mn = min(mn, ds[i]); }
    V fcol{0, 0, 0}; bool fc = false; const Pele &e = c.pe;
    for (int i = 0; i < N; i++) { float x = (ds[i] - mn) / (0.32f * c.P[i].k + 0.12f); if (x > 6) continue; const Prim &q = c.P[i]; float w = expf(-x); V k = mix(q.c0, q.c1, ts[i]);
      if (q.cb == 0) { float u = n.y + j * 0.25f; k = mix(e.flank, e.spine, ss(0.05f, 0.95f, u)); k = mix(k, e.belly, ss(-0.25f, -0.9f, u) * 0.7f); float v = fbm(p * 0.35f); k = k * (0.86f + 0.3f * v); }
      if (q.cb == 2) { if (!fc) { fcol = faceColor(c, c.H.in(p), j); fc = true; } k = fcol; hd += w; }
      col = col + k * w; fl += q.fur * w; fw = fw + q.flow * w; sw += w; }
    Fur r; r.c = col * (1 / sw); r.len = fl / sw; r.flow = fw * (1 / sw); r.head = hd / sw;
    for (const Paint &t : c.T) { float u, d = cone(p, t.a, t.b, t.ra, t.rb, u); float m = ss(t.soft * 0.5f, -t.soft * 0.5f, d + j * t.soft * 0.4f) * t.amt * (1 - 0.9f * r.head * (p.y > 0)); if (m > 0) r.c = mix(r.c, t.c, m); }
    if (r.head > 0.3f) { V l = c.H.in(p); float fr = ss(0.8f, 3.2f, l.z) * ss(4.6f, 3.2f, fabsf(l.x)); r.len = mix(r.len, e.lFace * mix(0.8f, 1.f, ss(4.6f, 2.5f, l.z)), fr * r.head); V no = v3(0, -0.9f, 5.2f), o = l - no; r.flow = mix(r.flow, c.H.dirOut(norm(v3(o.x * 1.1f, o.y + 0.2f, o.z * 0.7f - 1.2f))), r.head);
      for (int s = 0; s < 2; s++) { V q = R.eye[s].f.in(p); float dd = hypotf(q.x / 1.95f, q.y / 1.75f); if (q.z > 0) r.len *= mix(0.4f, 1.f, ss(0.85f, 1.35f, dd)); if (q.z > 0 && dd < 1.15f) r.c = mix(r.c, e.mask * 0.55f, ss(1.15f, 0.8f, dd)); } r.len *= mix(0.25f, 1.f, ss(0.7f, 1.6f, len(p - R.nose))); }
    return r;
  }
  // luz num ponto com normal (pele, olhos, gorro)
  V lit(V alb, V n, float sh, float occ, float spec, float gloss) const {
    float d = cl(dot(n, KEY)), sk = 0.5f + 0.5f * n.y; V L = CKEY * (d * sh) + (mix(GND, SKY, sk)) * occ + CRIM * (cl(dot(n, RIM)) * 0.5f * occ); V h = norm(KEY + EYE); V o = alb * L; float s = powf(cl(dot(n, h)), gloss) * spec * (0.3f + 0.7f * sh); return o + v3(s, s, s);
  }
  void put(int x, int y, float zz, V k, uint8_t m, float al = 1) { if (x < 0 || y < 0 || x >= W || y >= Hh) return; int i = y * W + x; if (zz < z[i]) return; if (al >= 0.999f) { col[i] = k; z[i] = zz; a[i] = 1; mat[i] = m; } else { col[i] = a[i] > 0 ? mix(col[i], k, al) : k; a[i] = a[i] + (1 - a[i]) * al; if (a[i] > 0.5f) z[i] = max(z[i], zz); if (m == 2) mat[i] = 2; } }
  V ray(int x, int y) const { float X = X0 + (x + 0.5f) / (PX * SS), Y = Y1 - (y + 0.5f) / (PX * SS); return v3(X, 0, 0) + UP * Y; }

  void drawSkin() {
    vector<float> tz((W / SS) * (Hh / SS), -1e9f); int w = W / SS;
    #pragma omp parallel for schedule(dynamic, 4)
    for (int y = 0; y < Hh / SS; y++) for (int x = 0; x < w; x++) {
      V o = ray(x * SS + 1, y * SS + 1); float t = 26; int i = 0; bool hit = false; for (; i < 70 && t > -26; i++) { float d = skin(o + EYE * t); if (d < 0.03f) { hit = true; break; } t -= max(d * 0.9f, 0.03f); } if (!hit) continue;
      V p = o + EYE * t, n = grad(p); tz[y * w + x] = t; Fur f = fur(p, n, 0); float ed; V k = f.c * mix(0.42f, 0.85f, ss(0.25f, 0.8f, f.c.y)); int id; skin(p, &id);
      if (id) for (int s = 0; s < 2; s++) if (earD(R.ear[s], p, &ed) < 0.35f) { V q = R.ear[s].f.in(p); float in = ss(0.05f, 0.3f, ed) * ss(0.25f, 0.9f, earW(R.ear[s], q.y / R.ear[s].h) - fabsf(q.x)); k = mix(c.pe.mask, c.pe.earIn * (0.5f + 0.5f * ss(0, R.ear[s].h * 0.6f, q.y)), in * 0.8f); }
      float occ = ao(p, n); k = lit(k, n, shadow(p, n, KEY) * 0.75f, occ, 0.02f, 12);
      for (int b = 0; b < SS; b++) for (int a = 0; a < SS; a++) put(x * SS + a, y * SS + b, t, k, 1);
    }
  }
  // risca um fio: pontos, espessura (px finais) e cores
  void strand(const V *p, const V *k, int n, float w0, float w1, uint8_t m, float al = 1) {
    for (int i = 0; i + 1 < n; i++) {
      float x0 = sx(p[i]), y0 = sy(p[i]), z0 = sz(p[i]), x1 = sx(p[i + 1]), y1 = sy(p[i + 1]), z1 = sz(p[i + 1]); float L = max(fabsf(x1 - x0), fabsf(y1 - y0)); int st = max(1, (int)ceilf(L)); bool vert = fabsf(y1 - y0) > fabsf(x1 - x0);
      for (int j = 0; j < st; j++) { float u = (j + 0.5f) / st, g = (i + u) / (n - 1), w = mix(w0, w1, g) * SS; float X = mix(x0, x1, u), Y = mix(y0, y1, u), Z = mix(z0, z1, u); V q = mix(k[i], k[i + 1], u); float al2 = al; if (w < 1) { al2 *= w; w = 1; }
        int h = (int)(w * 0.5f + 0.5f); for (int o = -h; o <= h; o++) { if (fabsf((float)o) > w * 0.5f) continue; int px = (int)floorf(X) + (vert ? o : 0), py = (int)floorf(Y) + (vert ? 0 : o); put(px, py, Z, q, m, al2); } }
    }
  }
  struct Root { V p, n, fl; V c; float len; uint32_t s; V loc; uint8_t m; float lift, wid, curl; };
  void shadeStrand(const Root &r) {
    Rng g{r.s | 1}; for (int i = 0; i < 3; i++) g(); float occ = ao(r.p, r.n), sh = shadow(r.p, r.n, KEY);
    V nz = v3(noise(r.loc * 0.9f) - 0.5f, noise(r.loc * 0.9f + v3(17, 3, 9)) - 0.5f, noise(r.loc * 0.9f + v3(5, 31, 2)) - 0.5f), nz2 = v3(noise(r.loc * 2.3f) - 0.5f, noise(r.loc * 2.3f + v3(17, 3, 9)) - 0.5f, noise(r.loc * 2.3f + v3(5, 31, 2)) - 0.5f); V rn = v3(g() - 0.5f, g() - 0.5f, g() - 0.5f);
    V fl = r.fl - r.n * dot(r.fl, r.n); float fm = len(fl); fl = fm > 1e-3f ? fl * (1 / fm) : fl; float L = r.len * (0.62f + 0.62f * g()) * (0.82f + 0.5f * noise(r.loc * 0.6f));
    V d0 = norm(r.n * r.lift + fl * 0.75f + nz * (1.5f * r.curl) + nz2 * (0.9f * r.curl) + rn * 0.42f), d1 = norm(r.n * (r.lift * 0.35f) + fl * 1.0f + nz * (1.7f * r.curl) + nz2 * (1.3f * r.curl) + v3(0, -0.22f, 0) + rn * 0.35f);
    const int N = 6; V p[N], k[N]; p[0] = r.p - r.n * 0.08f; for (int i = 1; i < N; i++) { float s = i / (float)(N - 1); p[i] = p[i - 1] + mix(d0, d1, s) * (L / (N - 1)); }
    float tone = 0.80f + 0.42f * g(), band = g() < 0.16f ? 0.62f : 1; V hv = norm(KEY + EYE);
    for (int i = 0; i < N; i++) {
      float s = i / (float)(N - 1); V T = norm(i ? p[i] - p[i - 1] : p[1] - p[0]); float nl = dot(r.n, KEY), wrap = cl((nl + 0.28f) / 1.28f), tl = dot(T, KEY), kk = sqrtf(max(0.f, 1 - tl * tl)); float dif = wrap * (0.62f + 0.5f * kk) * mix(0.10f, 1.f, sh); float dep = mix(0.34f, 1.08f, powf(s, 0.75f));
      V alb = r.c * (tone * mix(0.72f, band * 1.12f, s)); float sk = 0.5f + 0.5f * r.n.y; V amb = mix(GND, SKY, sk) * occ;
      float th = dot(T, hv), sp = powf(max(0.f, 1 - th * th), 14) * wrap * sh, sp2 = powf(max(0.f, 1 - (th + 0.12f) * (th + 0.12f)), 60) * wrap * sh; float edge = powf(1 - fabsf(dot(r.n, EYE)), 2.2f), rb = cl(dot(r.n, RIM) + 0.35f) * edge, rb2 = cl(dot(r.n, RIM2) + 0.3f) * edge;
      V lum = CKEY * dif + amb * 0.95f + CRIM * ((rb * 1.25f + rb2 * 0.55f) * (0.35f + 0.65f * occ)); k[i] = alb * lum * dep; V sc = mix(alb, v3(0.5f, 0.5f, 0.5f), 0.28f); k[i] = k[i] + sc * ((sp * 0.32f + sp2 * 0.30f) * dep) + v3(0.030f, 0.032f, 0.038f) * ((rb * 1.7f + rb2 + sp * 0.8f + 0.12f * occ) * dep);
    }
    strand(p, k, N, r.wid, r.wid * 0.45f, r.m);
  }
  void paintAll(vector<Root> &rs) {
    std::sort(rs.begin(), rs.end(), [](const Root &a, const Root &b) { return a.s < b.s; });
    #pragma omp parallel for schedule(dynamic, 128)
    for (int i = 0; i < (int)rs.size(); i++) shadeStrand(rs[i]);
  }
  // põe só o gorro por cima do gato já pronto
  void addHat() { hat = true; makeHat(); drawHatBase(); vector<Root> rs; hatFur(rs); paintAll(rs); }
  void drawFur() {
    vector<Root> rs; const Pele &e = c.pe; float area = 0;
    #pragma omp parallel
    {
      vector<Root> mine;
      #pragma omp for schedule(dynamic, 1) nowait
      for (int i = 0; i < (int)c.P.size(); i++) {
        const Prim &q = c.P[i]; V ax = q.b - q.a; float L = len(ax); V u = norm(ax), rf = fabsf(dot(u, c.body.z)) > 0.85f ? c.body.x : c.body.z; V s1 = norm(cross(u, rf)), s2 = cross(u, s1); float lat = PI * (q.ra + q.rb) * L, ca = 2 * PI * q.ra * q.ra, cb = 2 * PI * q.rb * q.rb;
        float A = q.kind == 0 ? lat + ca + cb : 4 * PI * powf((powf(q.r.x * q.r.y, 1.6f) + powf(q.r.x * q.r.z, 1.6f) + powf(q.r.y * q.r.z, 1.6f)) / 3, 1 / 1.6f); float den = e.dens * 26 * (q.fur < 0.6f ? 1.7f : 1); if (q.cb == 2) den *= 1.35f; int n = (int)(A * den);
        for (int k = 0; k < n; k++) {
          Rng g{(uint32_t)(i * 7919 + k * 104729 + 12345) | 1u}; g(); g(); V p, loc; if (q.kind == 0) { float w = g() * (lat + ca + cb), an = g() * 2 * PI, r2; V dir = s1 * cosf(an) + s2 * sinf(an); if (w < lat) { float t = g(); p = q.a + ax * t + dir * mix(q.ra, q.rb, t); loc = v3(cosf(an) * 5, sinf(an) * 5, t * L); } else { float h = g(); r2 = sqrtf(1 - h * h); bool b = w > lat + ca; p = (b ? q.b : q.a) + (dir * r2 + u * (b ? h : -h)) * (b ? q.rb : q.ra); loc = v3(cosf(an) * 5 * r2, sinf(an) * 5 * r2, b ? L + h * q.rb : -h * q.ra); } }
          else { float h = g() * 2 - 1, an = g() * 2 * PI, r2 = sqrtf(1 - h * h); V d = v3(r2 * cosf(an), h, r2 * sinf(an)); loc = d * q.r; float wt = len(v3(d.x / q.r.x, d.y / q.r.y, d.z / q.r.z)) * min(q.r.x, min(q.r.y, q.r.z)); if (g() > wt) continue; p = q.f.out(loc); }
          loc = loc + v3(i * 13.7f, i * 7.1f, i * 3.3f); float d = body(p); if (d < -1.1f || d > 0.5f) continue; V nn = grad(p); if (dot(nn, EYE) < -0.45f) continue; p = p - nn * d; d = body(p); p = p - nn * d;
          bool eye = false; if (q.cb == 2) { for (int s = 0; s < 2; s++) { V z = R.eye[s].f.in(p); if (z.z > 0) { V ed = norm(z); if (lidShape(c, ed, s ? 1 : -1) < 0.045f && c.openU + c.openL > 0.05f) eye = true; } } if (len(p - R.nose) < 0.75f) eye = true; } if (eye) continue;
          float j = g() * 2 - 1; Fur f = fur(p, nn, j); Root r; r.p = p; r.n = nn; r.fl = f.flow; r.c = f.c; r.len = f.len; r.s = (uint32_t)(i * 6151 + k * 3571 + 77); r.loc = loc; r.m = 1; r.lift = c.ck ? 0.42f : 0.62f; r.wid = (c.ck ? 0.034f : 0.040f) * PX * (f.len < 0.7f ? 0.85f : 1); r.wid = max(r.wid, 0.24f); r.curl = cl(f.len * 0.4f, 0.12f, 1); if (r.len > 0.02f) mine.push_back(r);
        }
      }
      #pragma omp critical
      rs.insert(rs.end(), mine.begin(), mine.end());
    }
    // orelhas: pelo curto atrás e na borda, tufos claros dentro
    for (int s = 0; s < 2; s++) { const Ear &E = R.ear[s]; Rng g{(uint32_t)(991 + s * 77)}; int n = (int)(E.h * E.w * 2 * e.dens * 60); for (int k = 0; k < n; k++) {
        float v = powf(g(), 1.15f), u = g() * 2 - 1; if (g() < 0.25f) u = (u > 0 ? 1 : -1) * (0.86f + 0.14f * fabsf(u)); float x = u * earW(E, v); bool fr = g() < 0.5f; float th = mix(0.42f, 0.16f, v) + 0.1f; V q = v3(x, v * E.h, earZ(E, x, v) + (fr ? th : -th)); bool edge = fabsf(u) > 0.84f || v > 0.93f; if (fr && !edge && g() < 0.72f) continue;
        Root r; r.p = E.f.out(q); r.n = norm(E.f.dirOut(v3(u * 0.5f, 0.1f, fr ? 1 : -1))); r.fl = norm(E.f.dirOut(v3(u * (edge ? 0.7f : 0.25f), 1, fr ? 0.1f : -0.1f))); r.c = e.mask; r.len = edge ? 0.5f : 0.42f; r.lift = 0.3f; r.curl = 0.15f; r.wid = max(0.034f * PX, 0.24f); r.s = (uint32_t)(k * 733 + s * 17 + 5); r.loc = q; r.m = 1;
        if (fr && !edge) { bool tuft = v < 0.55f && u * E.side < 0.2f; r.c = tuft ? mix(e.earIn, e.white, c.ck ? 0.35f : 0.6f) : mix(e.mask, e.earIn, 0.55f); r.len = tuft ? (c.ck ? 1.5f : 2.3f) : 0.4f; r.fl = norm(E.f.dirOut(v3(-E.side * (tuft ? -0.9f : 0), 0.9f, 0.35f))); r.curl = tuft ? 0.5f : 0.2f; }
        if (dot(r.n, EYE) < -0.6f) continue; if (body(r.p) < -0.1f) continue; rs.push_back(r); } }
    if (hat) hatFur(rs);
    paintAll(rs);
    (void)area;
  }
  void hatFur(vector<Root> &rs) {
    Rng g{4242}; for (int k = 0; k < 26000; k++) { float an = g() * 2 * PI, b = g() * 2 * PI; V q = v3((4.05f + 0.85f * cosf(b)) * cosf(an) * 1.06f, 0.35f + 1.05f * sinf(b), (4.05f + 0.85f * cosf(b)) * sinf(an)); V n = norm(v3(cosf(b) * cosf(an), sinf(b), cosf(b) * sinf(an))); Root r; r.p = hf.out(q); r.n = hf.dirOut(n); if (dot(r.n, EYE) < -0.4f) continue; r.fl = hf.dirOut(v3(-sinf(an) * 0.5f, -0.4f, cosf(an) * 0.5f)); r.c = v3(0.86f, 0.85f, 0.84f); r.len = 0.85f; r.lift = 1.0f; r.curl = 0.9f; r.wid = 0.045f * PX; r.s = k * 31 + 3; r.loc = q; r.m = 2; rs.push_back(r); }
    V pc = hatC.back(); for (int k = 0; k < 14000; k++) { float h = g() * 2 - 1, an = g() * 2 * PI, r2 = sqrtf(1 - h * h); V n = v3(r2 * cosf(an), h, r2 * sinf(an)); if (dot(n, EYE) < -0.4f) continue; Root r; r.p = pc + n * 1.15f; r.n = n; r.fl = v3(0, -0.3f, 0); r.c = v3(0.88f, 0.87f, 0.86f); r.len = 0.9f; r.lift = 1.2f; r.curl = 0.8f; r.wid = 0.045f * PX; r.s = k * 37 + 9; r.loc = n * 3; r.m = 2; rs.push_back(r); }
    for (int k = 0; k < 60000; k++) { size_t i = (size_t)(g() * (hatC.size() - 1)); float t = g(), an = g() * 2 * PI; V u = norm(hatC[i + 1] - hatC[i]), s1 = norm(cross(u, hf.z)), s2 = cross(u, s1), d = s1 * cosf(an) + s2 * sinf(an); V p = hatC[i] + (hatC[i + 1] - hatC[i]) * t + d * mix(hatR[i], hatR[i + 1], t); if (dot(d, EYE) < -0.3f) continue; auto fn = [&](V x) { return hatD(x); }; float dd = hatD(p); if (dd < -0.6f) continue; V n = gradOf(fn, p); p = p - n * dd; Root r; r.p = p; r.n = n; r.fl = u; float fold = 0.8f + 0.4f * noise(p * 0.8f); r.c = hex(0xd41f2c) * fold; r.len = 0.22f; r.lift = 0.6f; r.curl = 0.3f; r.wid = 0.05f * PX; r.s = k * 41 + 1; r.loc = p * 0.7f; r.m = 2; rs.push_back(r); }
  }
  void drawHatBase() { // miolo opaco do gorro por baixo dos fios
    #pragma omp parallel for schedule(dynamic, 8)
    for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { V o = ray(x, y); V cc = o + EYE * sz(hf.out(v3(1.5f, 3, 0))); if (len(cc - hf.out(v3(1.5f, 3, 0))) > 9.5f) continue; float t = sz(hf.o) + 12; V pc = hatC.back(); auto fn = [&](V p) { return min(min(hatD(p), trim(p)), len(p - pc) - 1.15f); }; bool hit = false; float t0 = t; for (int i = 0; i < 50 && t > t0 - 26; i++) { float d = fn(o + EYE * t); if (d < 0.02f) { hit = true; break; } t -= max(d * 0.8f, 0.03f); } if (!hit) continue; V p = o + EYE * t; V n = gradOf(fn, p); bool wh = min(trim(p), len(p - pc) - 1.15f) < hatD(p); V k = wh ? v3(0.55f, 0.54f, 0.54f) : hex(0xb01824); put(x, y, t, lit(k, n, shadow(p, n, KEY), ao(p, n), 0.02f, 8), 2); }
  }
  void drawFace() {
    const Frame &H = c.H; const Pele &e = c.pe; if (H.z.z < -0.2f) return;
    // olhos
    for (int s = 0; s < 2; s++) { const Eye &E = R.eye[s]; if (dot(E.f.z, EYE) < 0.12f) continue; int sd = s ? 1 : -1; bool open = c.openU + c.openL > 0.05f; int cx = (int)sx(E.f.o), cy = (int)sy(E.f.o), rr = (int)(E.r * PX * SS * 1.1f); float cz = sz(E.f.o);
      float shE = 0.35f + 0.65f * shadow(E.f.o + E.f.z * E.r * 1.1f, E.f.z, KEY);
      for (int y = cy - rr; y <= cy + rr; y++) for (int x = cx - rr; x <= cx + rr; x++) { if (x < 0 || y < 0 || x >= W || y >= Hh) continue; V o = ray(x, y) - E.f.o; float oz = dot(o, EYE); V q = o - EYE * oz; float d2 = E.r * E.r - dot(q, q); if (d2 <= 0) continue; float zz = sqrtf(d2); V w = q + EYE * zz; V l = v3(dot(w, E.f.x), dot(w, E.f.y), dot(w, E.f.z)) * (1 / E.r); if (l.z < 0.15f) continue; int i = y * W + x; float Z = cz + zz; if (z[i] > Z + 1.35f) continue;
        float o1 = lidShape(c, l, sd);
        if (!open) { // olho fechado: risco escuro com a borda da pálpebra clara, para dar para ver de longe
          if (fabsf(l.x) > 0.80f) continue; float u = l.x / 0.74f, yy = l.y - sd * (c.ck ? 0.04f : -0.05f) * l.x, bow = c.lid ? 0.34f * (1 - u * u) - 0.14f : -0.32f * (1 - u * u) + 0.10f, t = yy - bow, th = 0.075f * (1 - 0.45f * u * u), fim = ss(1.08f, 0.85f, fabsf(u));
          float cl2 = ss(0.105f, 0.03f, fabsf(t - th - 0.075f)) * fim; col[i] = mix(col[i], c.ck ? v3(0.23f, 0.165f, 0.13f) : v3(0.27f, 0.20f, 0.15f), cl2 * 0.9f); float m = ss(th + 0.02f, th - 0.03f, fabsf(t)) * fim; col[i] = mix(col[i], v3(0.004f, 0.003f, 0.003f), m); a[i] = max(a[i], 1.f); continue; }
        if (o1 > 0.075f) continue; float in = ss(0.012f, -0.012f, o1); V k = v3(0.012f, 0.009f, 0.008f); // contorno escuro da pálpebra
        if (in > 0) {
          float ix = l.x - c.look.x * 0.18f + sd * 0.10f, iy = l.y - c.look.y * 0.22f - 0.01f, ir = hypotf(ix, iy), IR = 0.77f; float an = atan2f(iy, ix); float fib = 0.82f + 0.36f * noise(v3(cosf(an) * 9, sinf(an) * 9, ir * 3 + s * 7)); V in1 = c.ck ? hex(0xc9dde9) : hex(0xa3c6e8), out1 = c.ck ? hex(0x7fa3c2) : hex(0x4c84c0), limb = hex(0x16283f);
          V ic = mix(in1, out1, ss(0.24f, 0.60f, ir)) * fib; ic = mix(ic, limb, ss(0.60f, IR, ir)); V scl = hex(0xb9b4b0) * 0.5f; ic = mix(ic, scl, ss(IR, IR + 0.04f, ir)); float glow = 0.62f + 0.75f * cl(0.45f - iy * 0.9f + ix * 0.25f); ic = ic * glow;
          float pr = 0.66f * c.pupil, pxr = pr * (0.62f + 0.45f * c.pupil), dp = hypotf(ix / pxr, iy / (pr * 1.12f)); ic = mix(v3(0.003f, 0.004f, 0.007f), ic, ss(0.93f, 1.05f, dp)); float up = c.openU * 0.70f * powf(max(0.f, 1 - (l.x / 0.8f) * (l.x / 0.8f)), 0.50f); ic = ic * mix(0.35f, 1.f, ss(0.0f, 0.34f, up - (l.y - sd * (c.ck ? 0.04f : -0.05f) * l.x))); ic = ic * (0.75f + 0.55f * shE);
          float g1 = ss(1.0f, 0.75f, hypotf((l.x + 0.20f + sd * 0.10f) / 0.17f, (l.y - 0.30f * min(1.f, c.openU + 0.1f)) / 0.15f)), g2 = ss(1.0f, 0.5f, hypotf((l.x - 0.26f) / 0.12f, (l.y + 0.27f) / 0.09f)); float wet = ss(0.05f, 0.01f, fabsf(o1 + 0.045f)) * (l.y < 0 ? 0.22f : 0.05f); ic = ic + v3(1, 1.02f, 1.06f) * (g1 * 1.25f + g2 * 0.35f + wet); k = mix(k, ic, in); }
        float lid = ss(0.075f, 0.045f, o1); col[i] = lid >= 1 ? k : mix(col[i], k, lid); if (lid > 0.5f) z[i] = max(z[i], Z + 0.55f); a[i] = 1; if (mat[i] != 2) mat[i] = 1; }
    }
    // nariz e boca
    if (dot(H.z, EYE) > -0.1f) { int cx = (int)sx(R.nose), cy = (int)sy(R.nose), rr = (int)(1.5f * PX * SS); auto fn = [&](V p) { V l = H.in(p) - v3(0, -1.15f, 5.02f); float w = 0.86f - 0.42f * cl((0.35f - l.y) / 0.95f); float d = ell(v3(l.x / max(w, 0.2f) * 0.86f, l.y, l.z), v3(0.86f, 0.62f, 0.66f)); for (int s = -1; s <= 1; s += 2) { V n = l - v3(s * 0.40f, -0.12f, 0.62f); d = smax(d, 0.17f - len(v3(n.x * 0.75f, n.y * 1.35f, n.z)), 0.12f); } return d; };
      float shN = shadow(R.nose + H.z * 0.3f, H.z, KEY); for (int y = cy - rr; y <= cy + rr; y++) for (int x = cx - rr; x <= cx + rr; x++) { if (x < 0 || y < 0 || x >= W || y >= Hh) continue; V o = ray(x, y); float t = sz(R.nose) + 2.5f, t0 = t; bool hit = false; for (int i = 0; i < 40 && t > t0 - 5; i++) { float d = fn(o + EYE * t); if (d < 0.01f) { hit = true; break; } t -= max(d * 0.7f, 0.012f); } if (!hit || z[y * W + x] > t + 0.75f) continue; V p = o + EYE * t, n = gradOf(fn, p); V l = H.in(p) - v3(0, -1.15f, 5.02f); V k = c.ck ? hex(0x33231f) : hex(0x3a2d2b); k = k * (0.8f + 0.4f * noise(l * 9)); for (int s = -1; s <= 1; s += 2) { V m = l - v3(s * 0.40f, -0.12f, 0.62f); k = k * mix(0.08f, 1.f, ss(0.12f, 0.26f, len(v3(m.x * 0.75f, m.y * 1.35f, m.z)))); } put(x, y, max(t, z[y * W + x]) + 0.01f, lit(k, n, shN, 0.9f, 0.20f, 26), 1); }
      auto on = [&](float x, float y) { V o = H.out(v3(x, y, 9)); float t = 0; for (int i = 0; i < 60; i++) { float d = skin(o - H.z * t); if (d < 0.02f) break; t += max(d * 0.8f, 0.02f); } return o - H.z * (t - (c.ck ? 0.22f : 0.3f)); }; V dk[8]; for (V &q : dk) q = c.ck ? v3(0.045f, 0.028f, 0.024f) : v3(0.006f, 0.004f, 0.004f); { V l[4]; for (int i = 0; i < 4; i++) l[i] = on(0, -1.72f - 0.22f * i) ; strand(l, dk, 4, 0.026f * PX, 0.026f * PX, 1); for (int s = -1; s <= 1; s += 2) { V m[8]; for (int i = 0; i < 8; i++) { float u = i / 7.f; m[i] = on(s * 1.85f * u, -2.62f - 0.62f * sinf(powf(u, 0.75f) * PI * 0.80f) + 0.42f * u * u); } strand(m, dk, 8, 0.030f * PX, 0.016f * PX, 1); } }
      if (c.tongue > 0.02f) { V tp = H.out(v3(0, -3.0f - 0.3f * c.tongue, 4.9f)); auto ft = [&](V p) { V l = H.in(p - tp + H.o); return ell(l, v3(0.62f, 0.35f + 0.55f * c.tongue, 0.42f)); }; int tx = (int)sx(tp), ty = (int)sy(tp), r2 = (int)(1.3f * PX * SS); for (int y = ty - r2; y <= ty + r2; y++) for (int x = tx - r2; x <= tx + r2; x++) { V o = ray(x, y); float t = sz(tp) + 1.5f, t0 = t; bool hit = false; for (int i = 0; i < 30 && t > t0 - 3; i++) { float d = ft(o + EYE * t); if (d < 0.01f) { hit = true; break; } t -= max(d * 0.8f, 0.015f); } if (!hit) continue; V p = o + EYE * t; put(x, y, t + 0.3f, lit(hex(0xe58a92), gradOf(ft, p), 0.9f, 0.9f, 0.12f, 20), 1); } }
    }
    // bigodes e sobrancelhas
    Rng g{77}; for (int s = -1; s <= 1; s += 2) { for (int i = 0; i < 9; i++) { float row = (i % 3) - 1, u = i / 9.f; V p[8], k[8]; V b = v3(s * (1.35f + 0.5f * u), -2.15f - 0.38f * row, 5.0f - 0.55f * u), d = norm(v3(s * 1.0f, 0.16f - 0.24f * row + (g() - 0.5f) * 0.18f, 0.12f - 0.35f * u)); float L = 5.6f + 2.6f * g(); for (int j = 0; j < 8; j++) { float t = j / 7.f; p[j] = H.out(b + d * (L * t) + v3(0, -1.5f * t * t, -1.9f * t * t)); k[j] = v3(0.92f, 0.9f, 0.86f) * (0.75f + 0.35f * t); } strand(p, k, 8, 0.050f * PX, 0.014f * PX, 1, 0.9f); }
      for (int i = 0; i < 4; i++) { V p[7], k[7]; V b = v3(s * (2.0f + 0.35f * i), 2.35f, 4.0f - 0.2f * i), d = norm(v3(s * (0.15f + 0.22f * i), 1, 0.35f)); float L = 3.0f + 1.2f * g(); for (int j = 0; j < 7; j++) { float t = j / 6.f; p[j] = H.out(b + d * (L * t) + v3(s * 0.5f * t * t, -0.3f * t * t, -0.9f * t * t)); k[j] = v3(0.85f, 0.82f, 0.78f) * 0.8f; } strand(p, k, 7, 0.036f * PX, 0.012f * PX, 1, 0.75f); } }
  }
  // junta tudo no tamanho final. parte 0 = gato, 2 = só o gorro
  void resolve(vector<float> &out, bool soGorro = false) const { int w = W / SS, h = Hh / SS; out.assign(w * h * 4, 0); for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { V s{0, 0, 0}; float al = 0; for (int b = 0; b < SS; b++) for (int q = 0; q < SS; q++) { int i = (y * SS + b) * W + x * SS + q; float A = soGorro && mat[i] != 2 ? 0 : a[i]; V k = col[i]; k = v3(k.x / (1 + 0.16f * k.x), k.y / (1 + 0.16f * k.y), k.z / (1 + 0.16f * k.z)); s = s + k * A; al += A; } float *o = &out[(y * w + x) * 4]; if (al > 0) { o[0] = s.x / al; o[1] = s.y / al; o[2] = s.z / al; } o[3] = al / (SS * SS); } }
  void ground(vector<float> &out) const { if (!c.shadow) return; int w = W / SS, h = Hh / SS; vector<V> g; vector<float> r; for (const Prim &q : c.P) for (int i = 0; i < 3; i++) { V p = q.kind == 0 ? mix(q.a, q.b, i / 2.f) : q.f.o; float rr = q.kind == 0 ? mix(q.ra, q.rb, i / 2.f) : max(q.r.x, q.r.z) * 0.8f; if (p.y - rr < 5) { g.push_back(p); r.push_back(rr); } }
    for (int y = 0; y < h; y++) { float Y = Y1 - (y + 0.5f) / PX; float zz = -Y / sP; if (zz < -16 || zz > 20) continue; for (int x = 0; x < w; x++) { float *o = &out[(y * w + x) * 4]; if (o[3] > 0.995f) continue; float X = X0 + (x + 0.5f) / PX, s = 0; for (size_t i = 0; i < g.size(); i++) { float hh = max(0.f, g[i].y - r[i]), sr = r[i] * 0.95f + 0.7f + hh * 0.7f, d = hypotf(X - g[i].x - hh * 0.25f - 0.5f, (zz - g[i].z) * 0.9f) / sr; if (d < 2.2f) s = max(s, expf(-d * d * 1.3f) / (1 + hh * 0.55f)); } s = min(0.62f, s * 0.72f); float A = o[3] + (1 - o[3]) * s; if (A > 0) { V k = v3(0.012f, 0.010f, 0.016f); for (int q = 0; q < 3; q++) o[q] = (o[q] * o[3] + (&k.x)[q] * s * (1 - o[3])) / A; } o[3] = A; } } }
};
static void save(const string &fn, const vector<float> &o) { vector<uint8_t> b(o.size()); for (size_t i = 0; i < o.size(); i += 4) { for (int q = 0; q < 3; q++) b[i + q] = (uint8_t)(255 * powf(cl(o[i + q]), 1 / 2.2f) + 0.5f); b[i + 3] = (uint8_t)(255 * cl(o[i + 3]) + 0.5f); } FILE *f = fopen(fn.c_str(), "wb"); fwrite(b.data(), 1, b.size(), f); fclose(f); }
#ifndef SEM_MAIN
int main(int n, char **v) {
  string dir = v[1], who = v[2], pose = v[3]; int N = atoi(v[4]); bool hat = n > 5 && atoi(v[5]); if (n > 6) PX = atof(v[6]); int only = n > 7 ? atoi(v[7]) : -1;
  int modo = n > 5 ? atoi(v[5]) : 0;
  for (int i = 0; i < N; i++) {
    if (only >= 0 && i != only) continue; Cat c = makeCat(who, pose, i / (float)N); char nm[300]; vector<float> o; auto nome = [&](const char *q) { snprintf(nm, 300, "%s/%s-%s-%02d%s", dir.c_str(), who.c_str(), pose.c_str(), i, q); return string(nm); };
    auto faz = [&](bool h) { Scene *s = new Scene(c, h); s->drawSkin(); if (h) s->drawHatBase(); s->drawFur(); s->drawFace(); return s; };
    Scene *s = faz(modo == 1); s->resolve(o); if (modo != 2) s->ground(o); save(nome(modo == 1 ? "-gorro" : "") + ".rgba", o); V t = c.H.out(v3(0, 5, 0)); printf("%s %d %d %.2f %.2f %.2f %.2f\n", nm, s->W / SS, s->Hh / SS, t.x, dot(t, UP), c.H.o.x, dot(c.H.o, UP)); fflush(stdout);
    if (modo == 2) { std::fill(o.begin(), o.end(), 0.f); s->ground(o); save(nome("-sombra") + ".rgba", o); s->addHat(); s->resolve(o, true); save(nome("-gorro") + ".rgba", o); }
    delete s;
  }
}
#endif
