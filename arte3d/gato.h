// O corpo dos gatos: esqueleto, formas, pelagem e as poses.
// Medidas em "células": o gato sentado tem umas 36 de altura. x = direita, y = cima, z = para a câmera.
#pragma once
#include "base.h"

struct Prim { int kind; V a, b, r; float ra, rb, k; V c0, c1; float cb; float fur; V flow; Frame f; };        // pedaço do corpo com pelo
struct Paint { V a, b; float ra, rb, soft; V c; float amt; };                                                 // mancha de cor
struct Pele { V spine, flank, belly, leg, paw, tail, mask, faceOut, white, earIn; float lBody, lChest, lLeg, lPaw, lTail, lFace, lCheek, dens, bend; };

struct Cat {
  bool ck = true; vector<Prim> P; vector<Paint> T; Pele pe;
  Frame body, H; bool shadow = true, chao = false; // chao = o joelho não pode passar do piso
  float openU = 1, openL = 1; int lid = 0; // 0 dorme (curva para baixo), 1 feliz (curva para cima)
  float earBack = 0, tongue = 0, pupil = 0.62f; V look = {0, 0, 0};
  V bc; float br = 0;

  V W(float f, float u, float s) const { return body.o + body.x * f + body.y * u + body.z * s; }
  void setBody(float yawDeg, V at = {0, 0, 0}) { float a = rad(yawDeg); body.o = at; body.x = v3(cosf(a), 0, sinf(a)); body.y = v3(0, 1, 0); body.z = v3(-sinf(a), 0, cosf(a)); }
  // cabeça: yaw 90 = olhando para a câmera, 0 = para a direita
  void setHead(V at, float yaw, float pitch, float roll) {
    float a = rad(yaw), p = rad(pitch), r = rad(roll); V z = v3(cosf(a) * cosf(p), sinf(p), sinf(a) * cosf(p)), x = norm(cross(v3(0, 1, 0), z)), y = cross(z, x);
    H.s = ck ? 1.26f : 1.28f; H.o = at + v3(0, 0.9f, 0); H.z = z; H.x = x * cosf(r) + y * sinf(r); H.y = y * cosf(r) - x * sinf(r);
  }
  Prim &cap(V a, V b, float ra, float rb, float k, V c0, V c1, float fur, V flow) { Prim q{}; q.kind = 0; q.a = a; q.b = b; q.ra = ra; q.rb = rb; q.k = k; q.c0 = c0; q.c1 = c1; q.cb = 1; q.fur = fur; q.flow = flow; P.push_back(q); return P.back(); }
  Prim &elp(V c, V r, float k, V col, float fur, V flow, const Frame &fr) { Prim q{}; q.kind = 1; q.a = c; q.r = r; q.k = k; q.c0 = q.c1 = col; q.cb = 1; q.fur = fur; q.flow = flow; q.f = fr; q.f.o = c; P.push_back(q); return P.back(); }
  void paint(V a, V b, float ra, float rb, float soft, V c, float amt = 1) { T.push_back({a, b, ra, rb, soft, c, amt}); }

  void coat() {
    if (ck) pe = {hex(0x4c372b), hex(0x82634d), hex(0x987860), hex(0x36261f), hex(0xfffaf4), hex(0x2c201b), hex(0x1f1715), hex(0x3d2c25), hex(0xfffcf8), hex(0xa08078), 1.0f, 1.5f, .5f, .32f, 1.0f, .46f, .8f, 2.6f, .9f};
    else pe = {hex(0x5e4a3a), hex(0x90765d), hex(0xae967a), hex(0x32251e), hex(0x2e221d), hex(0x30241e), hex(0x261c18), hex(0x9a8068), hex(0xccb799), hex(0x8f746a), 2.1f, 3.0f, .95f, .5f, 3.1f, .62f, 1.9f, 1.9f, 1.3f};
  }
  // perna com duas partes; o joelho dobra para o lado de "bend"
  void leg(V hip, V foot, float l1, float l2, V bend, float r0, float r1, float r2, V toe, bool hind, float dark = 1) {
    V d = foot - hip; float L = min(len(d), (l1 + l2) * 0.995f); V u = norm(d); float a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrtf(max(l1 * l1 - a * a, 0.f)); V b = norm(bend - u * dot(bend, u)), kn = hip + u * a + b * h; foot = hip + u * L; if (chao) kn.y = max(kn.y, 2.3f);
    V dn = norm(foot - kn), top = mix(pe.flank, pe.leg, hind ? 0.35f : 0.3f);
    cap(hip, kn, r0, r1, 1.8f, top, mix(top, pe.leg, 0.7f * dark), pe.lLeg * 1.5f, norm(kn - hip));
    cap(kn, foot, r1, r2, 1.0f, mix(top, pe.leg, 0.7f * dark), pe.leg, pe.lLeg, dn);
    paw(foot, toe);
  }
  void paw(V at, V toe) {
    V side = norm(cross(v3(0, 1, 0), toe)); Frame f{at, toe, norm(cross(toe, side)), side, 1}; if (f.y.y < 0) f.y = f.y * -1;
    V c = ck ? pe.white : pe.paw; elp(at + toe * 0.9f, v3(2.2f, 1.45f, 1.75f), 0.9f, c, pe.lPaw, toe, f);
    for (int i = -1; i <= 1; i++) elp(at + toe * (2.35f - 0.25f * abs(i)) + side * (i * 1.05f) - f.y * 0.25f, v3(1.0f, 0.95f, 0.72f), 0.35f, c, pe.lPaw * 0.7f, toe, f);
    if (ck) paint(at, at + toe * 2, 2.4f, 2.2f, 1.1f, pe.white);
  }
  void tail(vector<V> c, float r0, float r1) { // curva suave por pontos de controle
    const int N = 12; V prev{}; float pr = 0; for (int i = 0; i <= N; i++) {
      float s = i / (float)N; vector<V> q = c; while (q.size() > 1) { for (size_t j = 0; j + 1 < q.size(); j++) q[j] = mix(q[j], q[j + 1], s); q.pop_back(); }
      float r = ck ? mix(r0, r1, s) : mix(r0, r1, s) * (0.8f + 0.9f * sinf(PI * min(1.f, 0.15f + s * 0.85f)));
      if (i) cap(prev, q[0], pr, r, i == 1 ? 1.5f : 0.6f, pe.tail, pe.tail, pe.lTail * (ck ? 1 : 0.55f + 0.45f * sinf(PI * min(1.f, .2f + s * .75f))), norm(q[0] - prev)); prev = q[0]; pr = r;
    }
  }
  void trunk(vector<V> c, vector<float> r, float up = 1) {
    for (size_t i = 0; i + 1 < c.size(); i++) { V back = norm(c[0] - c.back()); cap(c[i], c[i + 1], r[i], r[i + 1], 2.6f, pe.flank, pe.flank, pe.lBody * up, norm(back + v3(0, -0.55f, 0))).cb = 0; }
  }
  void neck(V a, V b, float ra, float rb) {
    cap(a, b, ra, rb, 3.0f, ck ? pe.flank : pe.white, ck ? mix(pe.flank, pe.mask, 0.5f) : pe.white, pe.lChest, norm(a - b + v3(0, -0.2f, 0)));
  }
  void ruff(V c, float r) { if (!ck) paint(c, c, r, r, 6.0f, pe.white, 0.8f); }
};

// ---------- poses (t vai de 0 a 1 e fecha o ciclo) ----------
static inline float wv(float t, float k = 1, float o = 0) { return sinf(2 * PI * (t * k + o)); }
static inline float bump(float t, float c, float w) { float d = fabsf(t - c); d = min(d, 1 - d); return ss(w, w * 0.35f, d); }

static void sitBase(Cat &c, float t, float yaw, float headYaw, float pitch, float roll, V headOff, bool rightPaw = true) {
  bool ck = c.ck; float br = 0.18f * wv(t); c.setBody(yaw); Pele &p = c.pe; float f = ck ? 0.93f : 1.04f; auto W = [&](float a, float b, float s) { return c.W(a, b, s); };
  c.trunk({W(-5, 5.6f, 0), W(-2.2f, 11.5f, 0), W(1.8f, 17.2f + br, 0)}, {6.3f * f, (6.0f + br) * f, 4.9f * f});
  c.neck(W(2.2f, 18.5f + br, 0), W(3.6f, 23 + br, 0), 4.5f * f, 3.7f);
  for (int s = -1; s <= 1; s += 2) {
    Frame fr = c.body; c.elp(W(-2.6f, 5.0f, s * 5.0f * f), v3(6.0f, 4.7f, 3.0f), 1.6f, mix(p.flank, p.spine, 0.25f), c.pe.lBody * 0.8f, norm(W(-1, -0.6f, 0) - c.body.o), fr);
    c.cap(W(-1, 1.7f, s * 5.8f), W(3.4f, 1.3f, s * 6.0f), 1.6f, 1.3f, 1.2f, p.leg, p.leg, p.lLeg, c.body.x); c.paw(W(3.2f, 1.45f, s * 6.0f), c.body.x);
    if (s < 0 || rightPaw) c.leg(W(3.4f, 14.5f + br, s * 2.9f), W(5.8f, 1.8f, s * 2.35f), 6.6f, 6.6f, W(1, 0, 0) - c.body.o, 2.7f, 1.85f, 1.45f, c.body.x, false);
  }
  if (ck) { c.paint(W(8.2f, 21.5f, 0), W(8.4f, 11.5f, 0), 4.7f, 1.7f, 1.2f, p.white); c.paint(W(6.5f, 23, 0), W(8, 19, 0), 4.4f, 4.6f, 1.2f, p.white); } else { c.ruff(W(4.4f, 20, 0), 7.4f); }
  c.setHead(W(5.2f, 28.4f + br * 1.3f, 0) + headOff, headYaw, pitch, roll);
}
static Cat makeCat(const string &who, const string &pose, float t) {
  Cat c; c.ck = who == "cookie"; c.coat(); Pele &p = c.pe; bool ck = c.ck; auto W = [&](float a, float b, float s) { return c.W(a, b, s); }; auto D = [&](float a, float b, float s) { return norm(c.W(a, b, s) - c.body.o); };
  float f = ck ? 0.93f : 1.05f; float tr0 = ck ? 1.25f : 1.35f, tr1 = ck ? 0.75f : 1.0f; c.pupil = ck ? 0.66f : 0.5f; float lazy = ck ? 1.f : 0.84f;
  float bl = bump(t, 0.8125f, 0.03f) > 0.3f ? 0.f : 1.f; // piscadinha no meio do ciclo
  if (pose == "sit" || pose == "happy" || pose == "groom") {
    bool g = pose == "groom", h = pose == "happy"; float k = wv(t, 2);
    sitBase(c, t, 38, g ? 66 : 64 + 2 * wv(t), g ? -20 + 4 * k : -3 + (h ? 5 : 0), g ? 6 : h ? 7 * wv(t) : 2 * wv(t, 1, .2f), g ? v3(0.6f, -1.6f + .3f * k, 0.8f) : v3(0, h ? 0.2f : 0, 0), !g);
    c.tail({W(-9, 2.4f, 1), W(-12, 1.6f, 7), W(-4, 1.4f, 12), W(5, 1.6f, 11), W(9 + 1.4f * wv(t), 3.2f + 1.6f * wv(t, 1, .25f), 8.6f)}, tr0, tr1);
    c.openU = lazy * bl; if (h) { c.openU = c.openL = 0; c.lid = 1; }
    if (g) { c.openU = c.openL = 0; c.tongue = 0.5f + 0.5f * k; V paw = c.H.out(v3(-1.2f, -5.0f + 1.0f * k, 8.2f)); c.leg(W(3.4f, 14.5f, 2.9f), paw, 6.6f, 7.4f, W(1, -1.2f, 0.7f) - c.body.o, 2.7f, 1.85f, 1.45f, norm(c.H.dirOut(v3(0.35f, 0.9f, -0.15f))), false); }
  } else if (pose == "back") {
    sitBase(c, t, -128, -108, -4, 3 * wv(t), v3(0, -0.6f, 0)); c.earBack = 0.55f + 0.25f * bump(t, .5f, .1f); float k = wv(t);
    c.tail({W(-9, 2.4f, 0), W(-14, 1.6f, -1), W(-17, 1.6f, -7), W(-13, 1.8f, -13), W(-9, 3.0f + 2.4f * max(0.f, k), -15 - k)}, tr0, tr1);
  } else if (pose == "walk" || pose == "run" || pose == "jumpUp" || pose == "jumpDown") {
    bool w = pose == "walk", r = pose == "run"; float ph = 2 * PI * t; c.setBody(w ? 30 : 24); float bob = w ? 0.35f * wv(t, 2) : r ? 1.4f * sinf(ph) + 0.6f : 0, pit = w ? 0 : r ? 1.8f * cosf(ph) : pose == "jumpUp" ? 5 : -5;
    float st = r ? 1.2f * cosf(ph) : w ? 0 : 1.4f; V pel = W(-8.6f - st, 13.4f + bob - pit * 0.5f, 0), mid = W(-1, 13.0f + bob - (r ? 0.8f * cosf(ph) : 0), 0), che = W(6.6f + st, 14.0f + bob + pit * 0.6f, 0);
    c.trunk({pel, mid, che}, {4.7f * f, 5.0f * f, 5.0f * f}); V nk = che + (W(4.0f, 5.6f, 0) - c.body.o); c.neck(che + (W(1, 1.5f, 0) - c.body.o), nk, 4.4f * f, 3.5f);
    for (int s = -1; s <= 1; s += 2) for (int hd = 0; hd < 2; hd++) {
      float x, y; if (w) { float q = t + (hd ? 0.f : 0.25f) + (s > 0 ? 0.5f : 0.f); q -= floorf(q); if (q < 0.62f) { x = mix(4.0f, -4.0f, q / 0.62f); y = 0; } else { float a = (q - 0.62f) / 0.38f; x = mix(-4.0f, 4.0f, ss(0, 1, a)); y = 2.6f * sinf(PI * a); } }
      else if (r) { float o = ph + (hd ? PI * 0.12f * s : 0.35f * s); x = (hd ? -1.f : 1.f) * 8.2f * cosf(o); y = max(0.f, 2.8f * sinf(o * 1.f + (hd ? PI * 0.6f : 0.4f))) + max(0.f, 1.4f * cosf(ph)); }
      else { x = hd ? -8 : 8; y = pose == "jumpUp" ? (hd ? 0.6f : 7) : (hd ? 6.5f : 1.2f); }
      V hip = hd ? pel + (W(-0.4f, -0.6f, s * 2.7f) - c.body.o) : che + (W(0.2f, -1.4f, s * 2.7f) - c.body.o); V ft = W((hd ? -8.6f : 7.2f) + x, 1.7f + y, s * 2.7f);
      V toe = w ? norm(W(1, y > 0.4f ? -0.35f : 0, 0) - c.body.o) : norm(W(1, hd ? -0.5f : 0.1f, 0) - c.body.o); c.leg(hip, ft, hd ? 6.9f : 6.4f, hd ? 6.6f : 6.4f, W(hd ? 1 : -1, 0.1f, 0) - c.body.o, hd ? 3.3f : 2.7f, hd ? 1.75f : 1.75f, 1.4f, toe, hd);
    }
    if (ck) c.paint(nk + D(1, -0.2f, 0) * 3.4f, che + D(1, -0.5f, 0) * 4.4f, 3.9f, 1.8f, 1.2f, p.white); else c.ruff(nk, 6.6f);
    c.setHead(nk + (W(2.6f, 4.6f, 0) - c.body.o) + v3(0, w ? 0.2f * wv(t, 2, .1f) : 0, 0.6f), w ? 52 : 44, w ? -3 : pose == "jumpUp" ? 8 : pose == "jumpDown" ? -10 : -2, 0);
    float k = wv(t); if (w) c.tail({pel + D(-1, 0.3f, 0) * 3, pel + (W(-9, 2, 0) - c.body.o), pel + (W(-9 + k, 11, k) - c.body.o), pel + (W(-4 + 1.6f * k, 15.5f, 1.5f * k) - c.body.o)}, tr0, tr1);
    else c.tail({pel + D(-1, 0.3f, 0) * 3, pel + (W(-8, 3, 0) - c.body.o), pel + (W(-13, 5 + 2 * k, 0) - c.body.o), pel + (W(-15, 9 - 3 * k, 0) - c.body.o)}, tr0, tr1);
    c.openU = w ? lazy * bl : 1; if (!w && !r) c.shadow = false;
  } else if (pose == "sleep") {
    float br = 0.35f * wv(t); c.setBody(0); float q = ck ? 0.95f : 1.05f; c.trunk({v3(-9.5f, 5.2f, 3.2f), v3(-8.5f, 5.8f + br * .6f, -3), v3(-1.5f, 6.4f + br, -5.6f), v3(6.0f, 5.8f + br * .5f, -3.4f)}, {5.1f * q, (5.7f) * q + br * .6f, 5.9f * q + br * .7f, 4.7f * q});
    Frame fr = c.body; c.elp(v3(-5.6f, 4.6f, 4.0f), v3(5.6f, 4.4f, 3.6f), 1.6f, mix(p.flank, p.spine, .15f), p.lBody * .8f, v3(-0.6f, -0.6f, 0.3f), fr);
    c.neck(v3(6.0f, 6.2f, -2.4f), v3(8.6f, 7.0f, 1.0f), 4.2f, 3.6f); c.cap(v3(5, 2.6f, 2), v3(5.2f, 1.7f, 7.8f), 2.2f, 1.5f, 1.4f, p.leg, p.leg, p.lLeg, v3(0, 0, 1)); c.paw(v3(5.2f, 1.6f, 7.8f), norm(v3(-0.4f, 0, 1)));
    c.setHead(v3(9.6f, 7.4f + br * .25f, 5.0f), 78, -16, -13); if (!ck) c.ruff(v3(8, 6.5f, 0.5f), 6.2f); else c.paint(v3(8, 3.4f, 4), v3(7, 2.4f, 5), 3, 2.6f, 1.2f, p.white);
    c.tail({v3(-13, 2.6f, 3), v3(-14, 1.8f, 10), v3(-6, 1.5f, 12.5f), v3(2, 1.6f, 12), v3(4.2f, 1.9f, 10.6f)}, tr0, tr1); c.openU = c.openL = 0;
  } else if (pose == "loaf") {
    float br = 0.25f * wv(t); c.setBody(36); c.trunk({W(-8, 6.0f, 0), W(-1, 6.9f + br, 0), W(5.4f, 7.8f + br, 0)}, {5.9f * f, 6.4f * f + br * .5f, 5.1f * f}); c.neck(W(6, 9.4f, 0), W(8, 13.4f, 0), 4.4f * f, 3.6f); Frame fr = c.body;
    for (int s = -1; s <= 1; s += 2) { c.elp(W(-5.5f, 4.6f, s * 4.3f * f), v3(5.6f, 4.3f, 2.9f), 1.6f, mix(p.flank, p.spine, .2f), p.lBody * .8f, D(-1, -.6f, 0), fr); c.cap(W(4, 4.5f, s * 3.4f), W(9.0f, 1.8f, s * 2.5f), 2.5f, 1.5f, 1.6f, mix(p.flank, p.leg, .5f), p.leg, p.lLeg, D(1, -.3f, 0)); c.paw(W(9.2f, 1.5f, s * 2.1f), D(1, 0, -s * .25f)); }
    if (ck) c.paint(W(11, 13, 0), W(11.5f, 4.5f, 0), 4.4f, 2.0f, 1.2f, p.white); else c.ruff(W(8, 11.5f, 0), 7.0f);
    c.setHead(W(9.4f, 18.6f + br, 0), 66 + 3 * wv(t), -5, 2 * wv(t, 1, .3f)); c.openU = lazy * (ck ? .95f : .8f) * bl;
    c.tail({W(-13, 3, 0), W(-15, 1.8f, 6), W(-7, 1.4f, 11), W(1, 1.5f, 10), W(5 + wv(t), 2.2f, 8)}, tr0, tr1);
  } else if (pose == "play" || pose == "stretch") {
    c.chao = true; bool st = pose == "stretch"; float k = wv(t), up = st ? 0 : max(0.f, k), e = st ? ss(0, .5f, t < .5f ? t : 1 - t) * 1.0f : 0.4f; c.setBody(28); V pel = W(-8.4f, 13.2f + (st ? 0 : .5f * wv(t, 2)), st ? 0 : .8f * k), che = W(5.2f + e, 7.6f - e, 0);
    c.trunk({pel, W(-1.4f, 10.4f - e, 0), che}, {4.9f * f, 5.0f * f, 4.8f * f}); V nk = che + (W(3.6f, 2.6f, 0) - c.body.o); c.neck(che, nk, 4.3f * f, 3.6f);
    for (int s = -1; s <= 1; s += 2) { c.leg(pel + (W(-.4f, -.6f, s * 2.8f) - c.body.o), W(-8.0f, 1.7f, s * 3.0f), 6.9f, 6.4f, D(1, 0.1f, 0), 3.4f, 1.8f, 1.4f, c.body.x, true); bool sw = s > 0; c.leg(che + (W(.4f, -.8f, s * 3) - c.body.o), sw ? W(14.6f + e * 1.5f + 1.6f * up, 1.6f + 9.0f * up, 3.4f + 3.0f * up) : W(14.4f + e * 1.5f, 1.6f, -2.8f), 6.4f, 6.4f, D(-.5f, sw ? (up > .3f ? -.6f : .3f) : .4f, 0), 2.6f, 1.8f, 1.45f, sw ? norm(W(1, .9f * up, 0) - c.body.o) : c.body.x, false); }
    if (ck) c.paint(nk + D(1, -.4f, 0) * 3.4f, che + D(1, -.6f, 0) * 4, 3.8f, 2, 1.2f, p.white); else c.ruff(nk, 6.6f);
    c.setHead(nk + (W(2.8f, 4.4f, 0) - c.body.o) + v3(0, st ? -.8f : .4f * k, .8f), 58 + (st ? 0 : 5 * k), st ? 4 : 2 + 5 * up, st ? 0 : 6 * k); if (st) c.openU = c.openL = 0; else c.pupil = .82f;
    c.tail({pel + D(-1, .3f, 0) * 3, pel + (W(-7, 4, 0) - c.body.o), pel + (W(-7 + 2.5f * k, 12, 2.5f * k) - c.body.o), pel + (W(-3 + 4 * k, 16, 3 * k) - c.body.o)}, tr0, tr1);
  } else if (pose == "eat") {
    float k = wv(t); c.setBody(18); c.trunk({W(-7.5f, 6.6f, 0), W(-1, 8.6f, 0), W(5, 8.2f, 0)}, {5.8f * f, 5.6f * f, 4.7f * f}); V nk = W(8.6f, 8.2f, 0); c.neck(W(5.2f, 8.4f, 0), nk, 4.2f * f, 3.5f); Frame fr = c.body;
    for (int s = -1; s <= 1; s += 2) { c.elp(W(-5.4f, 5, s * 4.6f * f), v3(5.6f, 4.7f, 2.9f), 1.6f, mix(p.flank, p.spine, .2f), p.lBody * .8f, D(-1, -.6f, 0), fr); c.paw(W(-.6f, 1.5f, s * 5.2f), c.body.x); c.leg(W(5, 7.6f, s * 3.1f), W(6.6f, 1.7f, s * 3.0f), 4.4f, 4.4f, D(-1, 0, 0), 2.6f, 1.8f, 1.45f, c.body.x, false); }
    if (ck) c.paint(W(9.5f, 6, 0), W(8, 4, 0), 3.6f, 2, 1.2f, p.white); else c.ruff(nk, 6.2f);
    c.setHead(W(12.8f, 9.6f + .5f * k, 0) + v3(0, 0, 1.6f), 40, -26 + 5 * k, 0); c.openU = c.openL = 0; c.lid = 1;
    c.tail({W(-12, 4, 0), W(-17, 2, 2), W(-18, 3, -5), W(-15, 6 + k, -9)}, tr0, tr1);
  } else if (pose == "held") {
    float k = wv(t); c.setBody(78 + 6 * k); c.trunk({W(-.6f, 10, 0), W(-.4f, 16, 0), W(0, 21.5f, 0)}, {5.0f * f, 5.0f * f, 4.5f * f}, .9f); c.neck(W(0, 22, 0), W(.6f, 26, 0), 4.3f * f, 3.6f);
    for (int s = -1; s <= 1; s += 2) { float w2 = .9f * wv(t, 1, s * .2f); c.leg(W(1.0f, 21, s * 3.3f), W(4.6f + w2, 14.2f, s * 3.9f), 4.6f, 5.0f, D(-1, -.3f, s * .4f), 2.4f, 1.75f, 1.45f, D(.45f, -1, 0), false); c.leg(W(.6f, 9.4f, s * 2.9f), W(3.0f - w2, 1.9f, s * 3.7f), 5.0f, 5.2f, D(1, .2f, 0), 3.2f, 1.8f, 1.45f, D(.8f, -.75f, 0), true); }
    if (ck) { c.paint(W(4.4f, 24, 0), W(4.6f, 11, 0), 4.2f, 1.4f, 1.2f, p.white); } else c.ruff(W(1.4f, 23, 0), 6.6f);
    c.setHead(W(1.6f, 31.6f, 0), 80, 2, 4 * k); c.openU = ck ? 1.05f : .66f; c.openL = 1; c.pupil = ck ? .42f : .5f; c.tail({W(-3, 7, 0), W(-7, 3, 3), W(-8, -1, 8 + 2 * k), W(-5, 0, 13 + 2 * k)}, tr0, tr1); c.shadow = false;
  }
  if (bl == 0 && c.openU == 0) c.openL = 0;
  return c;
}
