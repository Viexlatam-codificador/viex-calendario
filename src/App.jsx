import { useState, useEffect, useMemo, useRef } from "react";
import {
  Plus, Trash2, Check, Loader2, CalendarDays, Copy, ChevronLeft, ChevronRight,
  Facebook, Instagram, Linkedin, Music2, Upload, X, AlertTriangle, Image as ImageIcon
} from "lucide-react";
import { supabase } from "./supabaseClient.js";
import "./App.css";

const PLATFORMS = [
  { id: "facebook", label: "Facebook", icon: Facebook },
  { id: "instagram", label: "Instagram", icon: Instagram },
  { id: "linkedin", label: "LinkedIn", icon: Linkedin },
  { id: "tiktok", label: "TikTok", icon: Music2 },
];

const CONTENT_TYPES = ["educativo", "comercial", "testimonial"];

const DEFAULT_BRAND = { name: "Viex Salud", color: "#0B7A75" };

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function App() {
  const [brands, setBrands] = useState([]);
  const [selectedBrandId, setSelectedBrandId] = useState(null);
  const [items, setItems] = useState([]);
  const [scope, setScope] = useState("active");
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandColor, setNewBrandColor] = useState("#0B7A75");

  useEffect(() => {
    bootstrap();
  }, []);

  useEffect(() => {
    if (selectedBrandId || scope === "all") loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBrandId, scope]);

  async function bootstrap() {
    setLoading(true);
    setErrorMsg("");
    try {
      const { data, error } = await supabase.from("brands").select("*").order("created_at");
      if (error) throw error;
      let list = data || [];
      if (list.length === 0) {
        const { data: created, error: insertErr } = await supabase
          .from("brands")
          .insert([DEFAULT_BRAND])
          .select();
        if (insertErr) throw insertErr;
        list = created || [];
      }
      setBrands(list);
      setSelectedBrandId(list[0]?.id || null);
    } catch (e) {
      setErrorMsg(
        "No se pudo conectar con la base de datos. Revisa que VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY estén bien configuradas, y que las tablas existan."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadItems() {
    try {
      let query = supabase.from("content_items").select("*").order("date", { ascending: false });
      if (scope === "active" && selectedBrandId) query = query.eq("brand_id", selectedBrandId);
      const { data, error } = await query;
      if (error) throw error;
      setItems(data || []);
    } catch (e) {
      setErrorMsg("No se pudo cargar el contenido guardado.");
    }
  }

  async function addBrand() {
    if (!newBrandName.trim()) return;
    try {
      const { data, error } = await supabase
        .from("brands")
        .insert([{ name: newBrandName.trim(), color: newBrandColor }])
        .select();
      if (error) throw error;
      const next = [...brands, ...(data || [])];
      setBrands(next);
      setSelectedBrandId(data[0].id);
      setShowAddBrand(false);
      setNewBrandName("");
    } catch (e) {
      setErrorMsg("No se pudo crear la marca.");
    }
  }

  async function addItem(item) {
    try {
      const { error } = await supabase.from("content_items").insert([item]);
      if (error) throw error;
      loadItems();
    } catch (e) {
      setErrorMsg("No se pudo guardar la publicación.");
    }
  }

  async function updateItem(id, patch) {
    try {
      const { error } = await supabase.from("content_items").update(patch).eq("id", id);
      if (error) throw error;
      loadItems();
    } catch (e) {
      setErrorMsg("No se pudo actualizar la publicación.");
    }
  }

  async function deleteItem(id) {
    try {
      const { error } = await supabase.from("content_items").delete().eq("id", id);
      if (error) throw error;
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (e) {
      setErrorMsg("No se pudo eliminar la publicación.");
    }
  }

  const brandMap = useMemo(() => {
    const m = {};
    brands.forEach((b) => (m[b.id] = b));
    return m;
  }, [brands]);

  const selectedBrand = brandMap[selectedBrandId] || null;

  return (
    <div className="vc-root">
      <header className="vc-header">
        <div>
          <span className="vc-eyebrow">Calendario de publicaciones</span>
          <h1>Viex Salud</h1>
        </div>
        <div className="vc-brand-switch">
          <select
            value={selectedBrandId || ""}
            onChange={(e) => setSelectedBrandId(e.target.value)}
          >
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button className="vc-icon-btn" title="Nueva marca" onClick={() => setShowAddBrand(true)}>
            <Plus size={15} />
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="vc-banner">
          <AlertTriangle size={14} /> {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="vc-empty"><Loader2 className="vc-spin" size={18} /> Cargando…</div>
      ) : (
        <main className="vc-main">
          <AddItemForm brand={selectedBrand} onAdd={addItem} />
          <CalendarBlock
            items={items}
            brandMap={brandMap}
            cursor={cursor}
            setCursor={setCursor}
            scope={scope}
            setScope={setScope}
          />
          <LibraryBlock
            items={items}
            brandMap={brandMap}
            onUpdate={updateItem}
            onDelete={deleteItem}
          />
        </main>
      )}

      {showAddBrand && (
        <div className="vc-modal-overlay" onClick={() => setShowAddBrand(false)}>
          <div className="vc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vc-modal-head">
              <h2>Nueva marca</h2>
              <button className="vc-icon-btn" onClick={() => setShowAddBrand(false)}><X size={16} /></button>
            </div>
            <label className="vc-field">
              <span>Nombre</span>
              <input value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} placeholder="Ej: Lina Cardona" />
            </label>
            <label className="vc-field">
              <span>Color</span>
              <input type="color" value={newBrandColor} onChange={(e) => setNewBrandColor(e.target.value)} />
            </label>
            <button className="vc-btn primary" onClick={addBrand}><Check size={14} /> Crear marca</button>
          </div>
        </div>
      )}
    </div>
  );
}

function AddItemForm({ brand, onAdd }) {
  const [date, setDate] = useState(todayISO());
  const [platform, setPlatform] = useState("facebook");
  const [type, setType] = useState("educativo");
  const [text, setText] = useState("");
  const [flyerUrl, setFlyerUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = `${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("flyers").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("flyers").getPublicUrl(path);
      setFlyerUrl(data.publicUrl);
    } catch (e) {
      alert("No se pudo subir el flyer. Revisa que el bucket 'flyers' exista y sea público.");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    if (!brand || !text.trim()) return;
    onAdd({
      brand_id: brand.id,
      date,
      platform,
      type,
      text: text.trim(),
      flyer_url: flyerUrl || null,
    });
    setText("");
    setFlyerUrl("");
  }

  return (
    <section className="vc-card">
      <h3>Guardar una publicación generada en el Studio</h3>
      <div className="vc-form-grid">
        <label className="vc-field">
          <span>Fecha</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="vc-field">
          <span>Red social</span>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label className="vc-field">
          <span>Tipo</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <label className="vc-field">
        <span>Texto (pégalo desde el Studio)</span>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Pega aquí el texto generado…" />
      </label>
      <div className="vc-field">
        <span>Flyer (opcional)</span>
        <div className="vc-flyer-row">
          {flyerUrl ? <img src={flyerUrl} alt="flyer" className="vc-flyer-preview" /> : <div className="vc-flyer-placeholder"><ImageIcon size={16} /></div>}
          <button className="vc-btn" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="vc-spin" size={13} /> : <Upload size={13} />} Subir PNG
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={handleFile} />
        </div>
      </div>
      <button className="vc-btn primary" onClick={submit} disabled={!text.trim()}>
        <CalendarDays size={14} /> Guardar en el calendario
      </button>
    </section>
  );
}

function CalendarBlock({ items, brandMap, cursor, setCursor, scope, setScope }) {
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString("es-CL", { month: "long", year: "numeric" });
  const firstDay = new Date(cursor.y, cursor.m, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function itemsForDay(d) {
    if (!d) return [];
    const iso = new Date(cursor.y, cursor.m, d).toISOString().slice(0, 10);
    return items.filter((it) => it.date === iso);
  }

  function shiftMonth(delta) {
    let m = cursor.m + delta, y = cursor.y;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setCursor({ y, m });
  }

  return (
    <section className="vc-card">
      <div className="vc-calendar-head">
        <div className="vc-calendar-nav">
          <button className="vc-icon-btn" onClick={() => shiftMonth(-1)}><ChevronLeft size={16} /></button>
          <strong>{monthLabel}</strong>
          <button className="vc-icon-btn" onClick={() => shiftMonth(1)}><ChevronRight size={16} /></button>
        </div>
        <div className="vc-chip-row">
          <button className={"vc-chip" + (scope === "active" ? " is-on" : "")} onClick={() => setScope("active")}>Esta marca</button>
          <button className={"vc-chip" + (scope === "all" ? " is-on" : "")} onClick={() => setScope("all")}>Todas</button>
        </div>
      </div>
      <div className="vc-grid-week">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="vc-weekday">{d}</div>)}
      </div>
      <div className="vc-grid-month">
        {cells.map((d, i) => (
          <div key={i} className={"vc-day" + (d ? "" : " is-empty")}>
            {d && <span className="vc-daynum">{d}</span>}
            {itemsForDay(d).map((it) => {
              const b = brandMap[it.brand_id];
              const p = PLATFORMS.find((x) => x.id === it.platform);
              if (!b) return null;
              return (
                <span key={it.id} className="vc-chip-dot" style={{ borderColor: b.color }} title={`${b.name} · ${p?.label}`}>
                  <span style={{ background: b.color }} /> {p?.label?.slice(0, 3)}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function LibraryBlock({ items, brandMap, onUpdate, onDelete }) {
  return (
    <section className="vc-card">
      <h3>Biblioteca de contenido</h3>
      {items.length === 0 && <p className="vc-muted">Aún no has guardado nada.</p>}
      {items.map((it) => {
        const b = brandMap[it.brand_id];
        const p = PLATFORMS.find((x) => x.id === it.platform);
        if (!b) return null;
        return (
          <div key={it.id} className="vc-library-row">
            <span className="vc-library-dot" style={{ background: b.color }} />
            <div className="vc-library-main">
              <div className="vc-library-top">
                <strong>{b.name}</strong>
                <span className="vc-tag">{p?.label}</span>
                <span className="vc-tag">{it.type}</span>
                <input type="date" value={it.date} onChange={(e) => onUpdate(it.id, { date: e.target.value })} />
              </div>
              <p>{it.text}</p>
              {it.flyer_url && <img src={it.flyer_url} alt="flyer" className="vc-library-flyer" />}
            </div>
            <div className="vc-library-actions">
              <CopyBtn text={it.text} />
              <button className="vc-icon-btn danger" onClick={() => onDelete(it.id)}><Trash2 size={13} /></button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="vc-icon-btn"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}
