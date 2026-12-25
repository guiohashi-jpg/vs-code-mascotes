// Cabeça dos gatos: crânio, focinho, orelhas, olhos e as cores do rosto. Tudo no sistema da cabeça (x = direita, y = cima, z = para onde olha).
#pragma once
#include "gato.h"
struct Ear { Frame f; float h, w; int side; };
struct Eye { Frame f; float r; };
struct Rosto { Ear ear[2]; Eye eye[2]; V nose; };

static Rosto headParts(Cat &c) {
  Rosto R; const Frame &H = c.H; bool ck = c.ck; Pele &p = c.pe; Frame f = H; auto at = [&](float x, float y, float z) { return H.out(v3(x, y, z)); };
  V out = H.z * -1; float w = ck ? 0.97f : 1.05f;
  size_t n0 = c.P.size(); const float hs = H.s; f.s = 1;
  c.elp(at(0, 0.3f, -0.6f), v3(5.25f * w, 4.75f, 4.9f), 1.6f, p.faceOut, p.lCheek, out, f);
  for (int s = -1; s <= 1; s += 2) {
    c.elp(at(s * 2.7f * w, -1.5f, 1.5f), v3(2.9f, 2.5f, 2.9f), 1.6f, p.faceOut, p.lCheek, out, f);
    c.elp(at(s * 1.05f, -2.3f, 4.15f), v3(1.5f, 1.2f, 1.45f), 0.7f, p.mask, p.lFace, out, f);
    c.elp(at(s * 2.35f, 2.05f, 2.7f), v3(1.9f, 1.0f, 1.3f), 1.2f, p.mask, p.lFace, out, f);
  }
  c.elp(at(0, -3.35f, 3.35f), v3(1.35f, 0.95f, 1.3f), 0.7f, p.mask, p.lFace, out, f);
  { Prim q{}; q.kind = 0; q.a = at(0, 1.4f, 3.7f); q.b = at(0, -0.9f, 4.75f); q.ra = 1.25f; q.rb = 0.9f; q.k = 1.0f; q.c0 = q.c1 = p.mask; q.cb = 1; q.fur = p.lFace; q.flow = out; c.P.push_back(q); }
  for (size_t i = n0; i < c.P.size(); i++) { Prim &q = c.P[i]; q.cb = 2; q.r = q.r * hs; q.ra *= hs; q.rb *= hs; } // 2 = usa a cor do rosto
  R.nose = at(0, -1.15f, 5.5f);
  for (int i = 0; i < 2; i++) {
    int s = i ? 1 : -1; float b = c.earBack; Ear &e = R.ear[i]; e.side = s; e.h = ck ? 5.9f : 4.9f; e.w = ck ? 2.75f : 2.6f;
    V up = norm(v3(s * (0.40f + 0.55f * b), 1 - 0.35f * b, -0.12f - 0.5f * b)), fz = norm(v3(s * (0.45f + 0.5f * b), 0.02f, 1)); fz = norm(fz - up * dot(fz, up)); V x = cross(up, fz);
    e.f.s = hs; e.f.o = at(s * (ck ? 3.25f : 3.45f), ck ? 2.9f : 2.75f, -0.7f); e.f.x = H.dirOut(x); e.f.y = H.dirOut(up); e.f.z = H.dirOut(fz);
    Eye &y = R.eye[i]; V ez = norm(v3(s * 0.26f, 0.03f, 1)), ex = norm(cross(v3(s * -0.16f, 1, 0), ez)), ey = cross(ez, ex); y.f = {at(s * 2.32f * (ck ? 1 : 1.02f), 0.25f, 2.75f), H.dirOut(ex), H.dirOut(ey), H.dirOut(ez), hs}; y.r = 1.95f * hs;
  }
  return R;
}
// orelha: concha fina e curvada. q = ponto no sistema da orelha
static inline float earW(const Ear &e, float v) { v = cl(v, -0.2f, 1); return v < 0 ? e.w : e.w * powf(max(1 - v, 0.f), 0.62f) * (1 + 0.22f * v); }
static inline float earZ(const Ear &e, float x, float v) { return -0.16f * x * x * (1.05f - 0.6f * cl(v)) + 0.5f * v - 0.7f * v * v; }
static inline float earD(const Ear &e, V p, float *side = nullptr) {
  V q = e.f.in(p); float v = q.y / e.h; if (q.y > e.h + 3 || q.y < -4 || fabsf(q.x) > e.w + 3 || fabsf(q.z) > 5) return max(max(q.y - e.h, -q.y - 2), max(fabsf(q.x) - e.w, fabsf(q.z) - 3)) * 0.8f + 0.4f;
  float dz = q.z - earZ(e, q.x, v), dx = fabsf(q.x) - earW(e, v); if (side) *side = dz; float dy = q.y - e.h * 0.985f;
  float a = max(dx * 0.75f, dy), b = fabsf(dz) - mix(0.42f, 0.16f, cl(v)); float d = min(max(a, b), 0.f) + sqrtf(max(a, 0.f) * max(a, 0.f) + max(b, 0.f) * max(b, 0.f)); return (d - 0.12f) * 0.8f;
}
// abertura do olho: <0 dentro. e = direção no olho (esfera de raio 1)
static inline float lidShape(const Cat &c, V e, int s) {
  float x = e.x, y = e.y - s * (c.ck ? 0.04f : -0.05f) * x; float k = 1 - (x / 0.80f) * (x / 0.80f); if (k <= 0) return 1 + (fabsf(x) - 0.8f);
  float arc = powf(k, 0.50f); float base = (c.openU + c.openL) < 0.05f ? 0 : 0.02f; float up = c.openU * 0.70f * arc + base, lo = -c.openL * 0.66f * arc - base; return max(y - up, lo - y);
}
static inline float seg2(float x, float y, float ax, float ay, float bx, float by) { float dx = bx - ax, dy = by - ay, t = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return hypotf(x - ax - dx * t, y - ay - dy * t); }
// cor do pelo no rosto; j = tremidinha de cada fio, para a borda das manchas ficar natural
static V faceColor(const Cat &c, V l, float j) {
  const Pele &p = c.pe; l.x += j * 0.28f; l.y += j * 0.22f;
  if (c.ck) {
    float r = len(v3(l.x * 0.92f, (l.y - 0.2f) * 0.95f, (l.z - 4) * 0.8f)); V col = mix(p.mask, p.faceOut, ss(4.0f, 7.2f, r)); col = mix(col, p.flank, ss(6.6f, 9.0f, r) * 0.8f);
    float front = ss(2.4f, 3.4f, l.z); // bigodinho branco em V de cabeça para baixo, maior de um lado, como o do Cookie
    float dl = hypotf((l.x + 0.98f) / 1.0f, (l.y + 2.52f) / 0.72f) - 1.0f, dr = hypotf((l.x - 0.92f) / 0.82f, (l.y + 2.60f) / 0.58f) - 1.0f, dc = hypotf(l.x / 1.45f, (l.y + 3.55f) / 1.0f) - 1.0f;
    return mix(col, p.white, front * ss(0.16f, -0.10f, min(min(dl, dr), dc)));
  }
  float r = len(v3(l.x * 0.86f, (l.y - 0.1f) * (l.y > 0 ? 0.80f : 0.95f), (l.z - 4.4f) * 0.7f)); V col = mix(p.mask, mix(p.mask, p.faceOut, 0.55f), ss(3.0f, 4.7f, r)); col = mix(col, p.faceOut, ss(4.2f, 5.8f, r)); col = mix(col, p.white, ss(5.2f, 7.0f, r) * 0.7f * ss(-3.5f, 0.5f, l.z)); col = mix(col, p.flank, ss(0.0f, -3.0f, l.z) * 0.6f);
  float br = min(hypotf((l.x - 1.7f) * 0.8f, (l.y - 2.9f) * 1.1f), hypotf((l.x + 1.7f) * 0.8f, (l.y - 2.9f) * 1.1f)); col = mix(col, p.faceOut, 0.55f * ss(1.3f, 0.2f, br) * ss(1, 3, l.z));
  return mix(col, p.mask, 0.6f * ss(2.4f, 4.6f, l.y) * ss(1.7f, 3.2f, fabsf(l.x)));
}
