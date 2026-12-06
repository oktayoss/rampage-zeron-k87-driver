// Minimal JSON value: parse + dump. UTF-8 strings.
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <utility>
#include <vector>

struct Json {
    enum Type { Null, Bool, Num, Str, Arr, Obj } t = Null;
    bool b = false;
    double n = 0;
    std::string s;
    std::vector<Json> a;
    std::vector<std::pair<std::string, Json>> o;

    static const Json& nul() { static Json j; return j; }

    const Json& operator[](const char* k) const {
        if (t != Obj) return nul();
        for (auto& p : o) if (p.first == k) return p.second;
        return nul();
    }
    const Json& operator[](size_t i) const { return (t == Arr && i < a.size()) ? a[i] : nul(); }
    bool has(const char* k) const { return &(*this)[k] != &nul(); }
    double num(double d = 0) const { return t == Num ? n : (t == Bool ? (b ? 1 : 0) : d); }
    int integer(int d = 0) const { return t == Num ? (int)n : d; }
    bool boolean(bool d = false) const { return t == Bool ? b : (t == Num ? n != 0 : d); }
    std::string str(const std::string& d = "") const { return t == Str ? s : d; }
    size_t size() const { return t == Arr ? a.size() : (t == Obj ? o.size() : 0); }

    Json& set(const std::string& k, Json v) {
        t = Obj;
        for (auto& p : o) if (p.first == k) { p.second = std::move(v); return p.second; }
        o.emplace_back(k, std::move(v));
        return o.back().second;
    }
    void push(Json v) { t = Arr; a.push_back(std::move(v)); }

    static Json S(std::string v) { Json j; j.t = Str; j.s = std::move(v); return j; }
    static Json N(double v) { Json j; j.t = Num; j.n = v; return j; }
    static Json B(bool v) { Json j; j.t = Bool; j.b = v; return j; }
    static Json A() { Json j; j.t = Arr; return j; }
    static Json O() { Json j; j.t = Obj; return j; }

    std::string dump() const { std::string out; write(out); return out; }

    static Json parse(const std::string& in, bool* ok = nullptr) {
        size_t i = 0;
        bool good = true;
        Json v = parseValue(in, i, good, 0);
        skipWs(in, i);
        if (i != in.size()) good = false;
        if (ok) *ok = good;
        return good ? v : Json();
    }

private:
    void write(std::string& out) const {
        switch (t) {
        case Null: out += "null"; break;
        case Bool: out += b ? "true" : "false"; break;
        case Num: {
            char buf[40];
            if (std::isfinite(n) && n == std::floor(n) && std::fabs(n) < 1e15)
                snprintf(buf, sizeof buf, "%lld", (long long)n);
            else if (std::isfinite(n))
                snprintf(buf, sizeof buf, "%.17g", n);
            else
                snprintf(buf, sizeof buf, "null");
            out += buf;
            break;
        }
        case Str: writeStr(out, s); break;
        case Arr:
            out += '[';
            for (size_t k = 0; k < a.size(); ++k) { if (k) out += ','; a[k].write(out); }
            out += ']';
            break;
        case Obj:
            out += '{';
            for (size_t k = 0; k < o.size(); ++k) {
                if (k) out += ',';
                writeStr(out, o[k].first);
                out += ':';
                o[k].second.write(out);
            }
            out += '}';
            break;
        }
    }
    static void writeStr(std::string& out, const std::string& v) {
        out += '"';
        for (unsigned char c : v) {
            switch (c) {
            case '"': out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\n': out += "\\n"; break;
            case '\r': out += "\\r"; break;
            case '\t': out += "\\t"; break;
            default:
                if (c < 0x20) { char buf[8]; snprintf(buf, sizeof buf, "\\u%04x", c); out += buf; }
                else out += (char)c;
            }
        }
        out += '"';
    }
    static void skipWs(const std::string& in, size_t& i) {
        while (i < in.size() && (in[i] == ' ' || in[i] == '\n' || in[i] == '\r' || in[i] == '\t')) ++i;
    }
    static void putUtf8(std::string& out, unsigned cp) {
        if (cp < 0x80) out += (char)cp;
        else if (cp < 0x800) { out += (char)(0xC0 | (cp >> 6)); out += (char)(0x80 | (cp & 0x3F)); }
        else if (cp < 0x10000) { out += (char)(0xE0 | (cp >> 12)); out += (char)(0x80 | ((cp >> 6) & 0x3F)); out += (char)(0x80 | (cp & 0x3F)); }
        else { out += (char)(0xF0 | (cp >> 18)); out += (char)(0x80 | ((cp >> 12) & 0x3F)); out += (char)(0x80 | ((cp >> 6) & 0x3F)); out += (char)(0x80 | (cp & 0x3F)); }
    }
    static bool hex4(const std::string& in, size_t& i, unsigned& v) {
        if (i + 4 > in.size()) return false;
        v = 0;
        for (int k = 0; k < 4; ++k) {
            char c = in[i++];
            v <<= 4;
            if (c >= '0' && c <= '9') v |= c - '0';
            else if (c >= 'a' && c <= 'f') v |= c - 'a' + 10;
            else if (c >= 'A' && c <= 'F') v |= c - 'A' + 10;
            else return false;
        }
        return true;
    }
    static bool parseString(const std::string& in, size_t& i, std::string& out) {
        if (in[i] != '"') return false;
        ++i;
        while (i < in.size()) {
            char c = in[i++];
            if (c == '"') return true;
            if (c != '\\') { out += c; continue; }
            if (i >= in.size()) return false;
            char e = in[i++];
            switch (e) {
            case '"': out += '"'; break;
            case '\\': out += '\\'; break;
            case '/': out += '/'; break;
            case 'b': out += '\b'; break;
            case 'f': out += '\f'; break;
            case 'n': out += '\n'; break;
            case 'r': out += '\r'; break;
            case 't': out += '\t'; break;
            case 'u': {
                unsigned cp;
                if (!hex4(in, i, cp)) return false;
                if (cp >= 0xD800 && cp <= 0xDBFF && i + 6 <= in.size() && in[i] == '\\' && in[i + 1] == 'u') {
                    size_t save = i;
                    i += 2;
                    unsigned lo;
                    if (hex4(in, i, lo) && lo >= 0xDC00 && lo <= 0xDFFF)
                        cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00);
                    else
                        i = save;
                }
                putUtf8(out, cp);
                break;
            }
            default: return false;
            }
        }
        return false;
    }
    static Json parseValue(const std::string& in, size_t& i, bool& ok, int depth) {
        Json v;
        skipWs(in, i);
        if (i >= in.size() || depth > 64) { ok = false; return v; }
        char c = in[i];
        if (c == '{') {
            v.t = Obj;
            ++i;
            skipWs(in, i);
            if (i < in.size() && in[i] == '}') { ++i; return v; }
            while (ok) {
                skipWs(in, i);
                std::string key;
                if (i >= in.size() || !parseString(in, i, key)) { ok = false; break; }
                skipWs(in, i);
                if (i >= in.size() || in[i] != ':') { ok = false; break; }
                ++i;
                Json child = parseValue(in, i, ok, depth + 1);
                v.o.emplace_back(std::move(key), std::move(child));
                skipWs(in, i);
                if (i < in.size() && in[i] == ',') { ++i; continue; }
                if (i < in.size() && in[i] == '}') { ++i; break; }
                ok = false;
            }
        } else if (c == '[') {
            v.t = Arr;
            ++i;
            skipWs(in, i);
            if (i < in.size() && in[i] == ']') { ++i; return v; }
            while (ok) {
                v.a.push_back(parseValue(in, i, ok, depth + 1));
                skipWs(in, i);
                if (i < in.size() && in[i] == ',') { ++i; continue; }
                if (i < in.size() && in[i] == ']') { ++i; break; }
                ok = false;
            }
        } else if (c == '"') {
            v.t = Str;
            if (!parseString(in, i, v.s)) ok = false;
        } else if (in.compare(i, 4, "true") == 0) { v.t = Bool; v.b = true; i += 4; }
        else if (in.compare(i, 5, "false") == 0) { v.t = Bool; v.b = false; i += 5; }
        else if (in.compare(i, 4, "null") == 0) { i += 4; }
        else {
            const char* start = in.c_str() + i;
            char* end = nullptr;
            double d = strtod(start, &end);
            if (end == start) { ok = false; return v; }
            v.t = Num;
            v.n = d;
            i += (size_t)(end - start);
        }
        return v;
    }
};
