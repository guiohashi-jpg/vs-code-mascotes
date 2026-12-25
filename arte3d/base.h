// Contas básicas do renderizador: vetores, ruído e formas (campos de distância).
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <string>
#include <vector>
using std::max; using std::min; using std::string; using std::vector;
struct V { float x, y, z; };
static inline V v3(float x, float y, float z) { return {x, y, z}; }
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 1e-6f ? a * (1 / l) : v3(0, 1, 0); }
static inline float cl(float x, float a = 0, float b = 1) { return x < a ? a : x > b ? b : x; }
static inline float mix(float a, float b, float t) { return a + (b - a) * t; }
static inline V mix(V a, V b, float t) { return a + (b - a) * t; }
static inline float ss(float a, float b, float x) { float t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static inline float smin(float a, float b, float k) { float h = max(k - fabsf(a - b), 0.f) / k; return min(a, b) - h * h * k * 0.25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static const float PI = 3.14159265f;
static inline float rad(float d) { return d * PI / 180; }
// cor "#rrggbb" para luz linear
static inline V hex(uint32_t c) { auto f = [](float s) { return powf(s / 255.f, 2.2f); }; return {f((c >> 16) & 255), f((c >> 8) & 255), f(c & 255)}; }

static inline float hsh(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.f; }
static inline float noise(V p) {
  int x = (int)floorf(p.x), y = (int)floorf(p.y), z = (int)floorf(p.z); float a = p.x - x, b = p.y - y, c = p.z - z;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  return mix(mix(mix(hsh(x, y, z), hsh(x + 1, y, z), a), mix(hsh(x, y + 1, z), hsh(x + 1, y + 1, z), a), b), mix(mix(hsh(x, y, z + 1), hsh(x + 1, y, z + 1), a), mix(hsh(x, y + 1, z + 1), hsh(x + 1, y + 1, z + 1), a), b), c);
}
static inline float fbm(V p) { return noise(p) * 0.55f + noise(p * 2.03f + v3(7, 3, 1)) * 0.3f + noise(p * 4.1f + v3(1, 9, 4)) * 0.15f; }

struct Frame { V o, x, y, z; float s = 1; V in(V p) const { V q = (p - o) * (1 / s); return {dot(q, x), dot(q, y), dot(q, z)}; } V out(V l) const { return o + (x * l.x + y * l.y + z * l.z) * s; } V dirOut(V l) const { return x * l.x + y * l.y + z * l.z; } };
static inline float cone(V p, V a, V b, float ra, float rb, float &t) { V ab = b - a; t = cl(dot(p - a, ab) / max(dot(ab, ab), 1e-6f)); return len(p - a - ab * t) - mix(ra, rb, t); }
static inline float ell(V p, V r) { float k0 = len(v3(p.x / r.x, p.y / r.y, p.z / r.z)), k1 = len(v3(p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z))); return k1 < 1e-6f ? -min(r.x, min(r.y, r.z)) : k0 * (k0 - 1) / k1; }
static inline float rbox(V p, V b, float r) { V q = v3(fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r); return len(v3(max(q.x, 0.f), max(q.y, 0.f), max(q.z, 0.f))) + min(max(q.x, max(q.y, q.z)), 0.f) - r; }
