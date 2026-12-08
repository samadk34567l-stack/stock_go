import { useEffect, useState } from "react";
import { stockgoApi } from "../services/api";
import "./SharedPages.css";
import "./GapTools.css";

function PageHero({ eyebrow, title, text }) {
  return (
    <section className="page-hero gap-hero">
      <div>
        <span className="page-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </section>
  );
}

function Guide({ title, steps }) {
  return (
    <section className="page-card gap-guide">
      <h2>{title}</h2>
      <ol>
        {steps.map((s, i) => (
          <li key={i}>
            <strong>{s[0]}</strong>
            <span>{s[1]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function useRun() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const run = async (fn, ok) => {
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fn();
      setMessage(res?.message || res?.data?.message || ok);
      return res;
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Action fail ho gaya.");
      return null;
    } finally {
      setLoading(false);
    }
  };
  return { message, error, loading, run };
}

function Alerts({ message, error }) {
  return (
    <>
      {message && <div className="page-alert success">{message}</div>}
      {error && <div className="page-alert error">{error}</div>}
    </>
  );
}

const SALE_MODES = {
  All_Modes: "Har tareeqa khula — fixed price, offer, auction aur barter sab.",
  Fixed_Price: "Sirf fixed price par sale hogi, offer ya auction nahi.",
  Offer: "Buyer offer bhejega, aap accept ya reject karein ge.",
  Auction: "Timed auction mein sab se zyada bid wala jeetega.",
  Barter_Priority: "Barter (maal ke badle maal) wale buyers pehle dikhein ge.",
};

const BRAND_MODES = {
  Open: "Brand sab ko nazar aayega.",
  Hide_Brand: "Brand chhupa rahega, sirf product dikhega.",
  City_Restricted: "Sirf un cities mein dikhega jo aap likhein ge.",
  Approved_Buyers_Only: "Sirf approved buyers ko dikhega.",
};

export function SaleModesPage() {
  const { message, error, loading, run } = useRun();
  const [form, setForm] = useState({ listingId: "", saleMode: "All_Modes", brandProtectionMode: "Open", restrictedCities: "", donationEligible: false, acceptanceWindowHours: 48 });
  const set = (k, v) => setForm((o) => ({ ...o, [k]: v }));
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Sale Modes & Brand Protection" text="Apni listing ke liye sale ka tareeqa aur brand ki hifazat yahan se set karein. Ye setting sirf aap ki apni listing par lagti hai." />
      <Alerts message={message} error={error} />
      <Guide title="Sale Modes — kaise kaam karta hai" steps={[
        ["Listing ID likhein", "Apni lot ki ID My Godam ya listing page se lein."],
        ["Sale mode chunein", "Fixed price, offer, auction ya barter priority — jo mode chunein ge, buyer usi tareeqe se khareed sakega."],
        ["Brand protection chunein", "Brand khula rakhein, chhupayein, ya sirf kuch cities/approved buyers tak mehdood karein."],
        ["Acceptance hours set karein", "Buyer ko offer accept karne ke liye kitne ghante milen ge — default 48 ghante."],
        ["Save karein", "Save hote hi listing par nayi setting lag jayegi."],
      ]} />
      <section className="page-card">
        <h2>Sale controls set karein</h2>
        <div className="page-form">
          <label>Listing ID<input value={form.listingId} onChange={(e) => set("listingId", e.target.value)} placeholder="Lot ki ID" /></label>
          <label>
            Sale mode
            <select value={form.saleMode} onChange={(e) => set("saleMode", e.target.value)}>
              {Object.keys(SALE_MODES).map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <p className="page-sub gap-note">{SALE_MODES[form.saleMode]}</p>
          <label>
            Brand protection
            <select value={form.brandProtectionMode} onChange={(e) => set("brandProtectionMode", e.target.value)}>
              {Object.keys(BRAND_MODES).map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <p className="page-sub gap-note">{BRAND_MODES[form.brandProtectionMode]}</p>
          <label>Restricted cities (comma se alag)<input value={form.restrictedCities} onChange={(e) => set("restrictedCities", e.target.value)} placeholder="Karachi, Lahore" /></label>
          <label>Acceptance hours<input type="number" min="1" max="720" value={form.acceptanceWindowHours} onChange={(e) => set("acceptanceWindowHours", e.target.value)} /></label>
          <label className="page-check"><input type="checkbox" checked={form.donationEligible} onChange={(e) => set("donationEligible", e.target.checked)} /> Donation ke liye eligible</label>
          <button disabled={loading || !form.listingId} onClick={() => run(() => stockgoApi.updateSaleControls(form.listingId, form), "Sale controls update ho gaye.")}>Save sale controls</button>
        </div>
      </section>
    </main>
  );
}

export function ManifestClaimsPage() {
  const { message, error, loading, run } = useRun();
  const [claims, setClaims] = useState([]);
  const [form, setForm] = useState({ listingId: "", manifestLine: "", issueType: "Quantity_Mismatch", expectedQuantity: "", observedQuantity: "" });
  const set = (k, v) => setForm((o) => ({ ...o, [k]: v }));
  const load = async () => { const res = await stockgoApi.getManifestClaims(); setClaims(res?.claims || res?.data?.claims || []); };
  useEffect(() => { load().catch(() => {}); }, []);
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Manifest Claims" text="Inspection ke waqt pallet/manifest mein farq mile to yahan per-line claim kholein. Cash payment se pehle seller claim review karega." />
      <Alerts message={message} error={error} />
      <Guide title="Manifest claim — kaise kaam karta hai" steps={[
        ["Listing ID aur manifest line likhein", "Jis line mein farq hai, wohi line likhein — masalan 'Line 3 - Shampoo 24 pcs'."],
        ["Issue chunein", "Quantity, condition, expiry, missing item ya damage — jo farq hai woh chunein."],
        ["Expected aur observed quantity likhein", "Manifest mein kitna likha tha aur asal mein kitna mila — dono likhein."],
        ["Claim open karein", "Claim seller ko jayega. Neeche apne tamam claims ki list aur un ki tafseel dekhein."],
      ]} />
      <section className="page-card">
        <h2>Naya claim kholein</h2>
        <div className="page-form">
          <label>Listing ID<input value={form.listingId} onChange={(e) => set("listingId", e.target.value)} placeholder="Lot ki ID" /></label>
          <label>Manifest line<input value={form.manifestLine} onChange={(e) => set("manifestLine", e.target.value)} placeholder="Line 3 - Shampoo 24 pcs" /></label>
          <label>
            Issue
            <select value={form.issueType} onChange={(e) => set("issueType", e.target.value)}>
              <option>Quantity_Mismatch</option><option>Condition_Mismatch</option><option>Expiry_Mismatch</option><option>Missing_Item</option><option>Damage</option>
            </select>
          </label>
          <label>Expected qty<input type="number" value={form.expectedQuantity} onChange={(e) => set("expectedQuantity", e.target.value)} /></label>
          <label>Observed qty<input type="number" value={form.observedQuantity} onChange={(e) => set("observedQuantity", e.target.value)} /></label>
          <button disabled={loading || !form.listingId || !form.manifestLine} onClick={async () => { const r = await run(() => stockgoApi.createManifestClaim(form), "Claim open ho gaya."); if (r) load(); }}>Open claim</button>
        </div>
      </section>
      <section className="page-card">
        <h2>Mere claims ({claims.length})</h2>
        {claims.map((c) => (
          <div key={c._id} className="gap-row">
            <strong>{c.manifestLine}</strong>
            <span>{c.issueType} • Expected {c.expectedQuantity} • Observed {c.observedQuantity}</span>
            <span className="page-sub">{c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}</span>
          </div>
        ))}
        {claims.length === 0 && <p className="page-empty">Abhi koi claim nahi hai.</p>}
      </section>
    </main>
  );
}

export function WatchlistPage() {
  const { message, error, loading, run } = useRun();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ targetName: "", listType: "Watch", reason: "" });
  const set = (k, v) => setForm((o) => ({ ...o, [k]: v }));
  const load = async () => { const res = await stockgoApi.getWatchlist(); setItems(res?.items || res?.data?.items || []); };
  useEffect(() => { load().catch(() => {}); }, []);
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Buyer Watchlist" text="Buyers ko Trusted, Watch ya Blocked list mein rakhein. Agli deal se pehle yahan check karein ke buyer kaisa raha hai." />
      <Alerts message={message} error={error} />
      <Guide title="Watchlist — kaise kaam karta hai" steps={[
        ["Buyer/shop ka naam likhein", "Jis buyer ko list mein rakhna hai, us ka naam likhein."],
        ["List type chunein", "Trusted — bharosemand buyer. Watch — nazar rakhein. Blocked — is se deal na karein."],
        ["Reason likhein", "Kyun is list mein daal rahe hain — taake baad mein yaad rahe."],
        ["List dekhein", "Neeche apni poori watchlist hai."],
      ]} />
      <section className="page-card">
        <h2>Buyer list mein add karein</h2>
        <div className="page-form">
          <label>Buyer/shop name<input value={form.targetName} onChange={(e) => set("targetName", e.target.value)} placeholder="Shop ka naam" /></label>
          <label>
            List type
            <select value={form.listType} onChange={(e) => set("listType", e.target.value)}>
              <option>Trusted</option><option>Watch</option><option>Blocked</option>
            </select>
          </label>
          <label>Reason<input value={form.reason} onChange={(e) => set("reason", e.target.value)} placeholder="Kyun list mein daal rahe hain" /></label>
          <button disabled={loading || !form.targetName} onClick={async () => { const r = await run(() => stockgoApi.createWatchlist(form), "Watchlist save ho gayi."); if (r) load(); }}>Save watchlist</button>
        </div>
      </section>
      <section className="page-card">
        <h2>Meri watchlist ({items.length})</h2>
        {items.map((it) => (
          <div key={it._id} className="gap-row">
            <strong>{it.targetName}</strong>
            <span className={`page-badge ${it.listType === "Trusted" ? "trusted" : "goods"}`}>{it.listType}</span>
            <span>{it.reason || "—"}</span>
          </div>
        ))}
        {items.length === 0 && <p className="page-empty">Watchlist khali hai.</p>}
      </section>
    </main>
  );
}

export function DonationRoutesPage() {
  const { message, error, loading, run } = useRun();
  const [form, setForm] = useState({ listingId: "", receiverType: "Discount_Grocer", receiverName: "", cartons: "" });
  const set = (k, v) => setForm((o) => ({ ...o, [k]: v }));
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Donation & Discount Routing" text="Near-expiry stock ko zaya hone se bachayein — discount grocer ya charity ko safe route se bhejein. Expired stock donate nahi ho sakta." />
      <Alerts message={message} error={error} />
      <Guide title="Donation route — kaise kaam karta hai" steps={[
        ["Listing ID likhein", "Jis lot ko donate/discount par bhejna hai, us ki ID likhein."],
        ["Receiver chunein", "Discount grocer ya charity — receiver ka naam likhein."],
        ["Cartons likhein", "Kitne cartons bhejne hain."],
        ["Route banayein", "Route banne par listing donation eligible ho jayegi. Expired lot par route nahi banega."],
      ]} />
      <section className="page-card">
        <h2>Donation route banayein</h2>
        <div className="page-form">
          <label>Listing ID<input value={form.listingId} onChange={(e) => set("listingId", e.target.value)} placeholder="Lot ki ID" /></label>
          <label>
            Receiver type
            <select value={form.receiverType} onChange={(e) => set("receiverType", e.target.value)}>
              <option>Discount_Grocer</option><option>Charity</option><option>Food_Bank</option>
            </select>
          </label>
          <label>Receiver name<input value={form.receiverName} onChange={(e) => set("receiverName", e.target.value)} placeholder="Receiver ka naam" /></label>
          <label>Cartons<input type="number" min="1" value={form.cartons} onChange={(e) => set("cartons", e.target.value)} placeholder="Kitne cartons" /></label>
          <button disabled={loading || !form.listingId || !form.receiverName} onClick={() => run(() => stockgoApi.createDonationRoute(form), "Donation route ban gaya.")}>Create donation route</button>
        </div>
        <p className="page-sub">Note: expiry guzar chuka stock donate nahi ho sakta — system compliance check karta hai.</p>
      </section>
    </main>
  );
}

export function PhotoDraftsPage() {
  const { message, error, loading, run } = useRun();
  const [draft, setDraft] = useState(null);
  const [form, setForm] = useState({ barcodeCode: "", titleHint: "", category: "", photoUrl: "" });
  const set = (k, v) => setForm((o) => ({ ...o, [k]: v }));
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Photo / Barcode Listing Draft" text="Photo ya barcode se listing ka draft banayein. AI title aur category suggest karega — expiry aur quantity aap khud confirm karein ge." />
      <Alerts message={message} error={error} />
      <Guide title="Photo draft — kaise kaam karta hai" steps={[
        ["Barcode likhein", "Product ka barcode likhein, ya khali chhodein."],
        ["Title hint likhein", "Product kya hai — masalan 'Shampoo 500ml'."],
        ["Draft banayein", "AI draft text aur category suggest karega."],
        ["Confirm karein", "Expiry, condition aur cartons confirm kiye baghair listing publish na karein."],
      ]} />
      <section className="page-card">
        <h2>Listing draft banayein</h2>
        <div className="page-form">
          <label>Barcode<input value={form.barcodeCode} onChange={(e) => set("barcodeCode", e.target.value)} placeholder="Barcode number" /></label>
          <label>Title hint<input value={form.titleHint} onChange={(e) => set("titleHint", e.target.value)} placeholder="Shampoo 500ml" /></label>
          <label>Category<input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Grocery_FMCG" /></label>
          <label>Photo URL<input value={form.photoUrl} onChange={(e) => set("photoUrl", e.target.value)} placeholder="https://... (optional)" /></label>
          <button disabled={loading} onClick={async () => { const r = await run(() => stockgoApi.createPhotoDraft(form), "Photo draft ban gaya."); if (r) setDraft(r?.draft || r?.data?.draft || null); }}>Create photo draft</button>
        </div>
      </section>
      {draft && (
        <section className="page-card">
          <h2>Draft tayyar hai</h2>
          <p><strong>Suggested title:</strong> {draft.suggestedTitle}</p>
          <p><strong>Category:</strong> {draft.suggestedCategory} • <strong>Stock type:</strong> {draft.suggestedStockType} • <strong>Condition:</strong> {draft.suggestedCondition}</p>
          <p>{draft.draftText}</p>
        </section>
      )}
    </main>
  );
}

export function NetTermsPage() {
  const [terms, setTerms] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    stockgoApi.getNetTerms().then((r) => setTerms(r?.data || r || null)).catch((e) => setError(e?.response?.data?.message || e.message));
  }, []);
  return (
    <main className="page-page">
      <PageHero eyebrow="Sale Module • Alag page" title="Net Terms Eligibility" text="Aap ka trust score dekh kar bataya jata hai ke Murabaha / net terms ke liye eligible hain ya nahi. Score completed deals, rating, KYC aur strikes se banta hai." />
      {error && <div className="page-alert error">{error}</div>}
      <Guide title="Score kaise banta hai" steps={[
        ["Completed deals", "Har completed deal score barhata hai."],
        ["Rating", "Achhi rating se score barhta hai."],
        ["KYC Approved", "KYC approve hone par extra points milte hain."],
        ["Strikes", "Fraud ya dispute strikes score kam karte hain."],
        ["Eligibility", "Score 60 ya zyada aur zero strikes par Murabaha / net terms review eligible hota hai."],
      ]} />
      {terms && (
        <section className="page-card">
          <h2>Aap ka score: {terms.score} / 100</h2>
          <p><strong>Eligible:</strong> {terms.eligible ? "Haan — Murabaha / net terms review eligible" : "Abhi nahi"}</p>
          <p>{terms.suggestedTerms}</p>
          <p className="page-sub">{terms.note}</p>
          <p className="page-sub">Score barhane ke liye: cash-spot deals complete karein, rating achhi rakhein aur KYC approve karwayein.</p>
        </section>
      )}
      {!terms && !error && <p className="page-empty">Score load ho raha hai...</p>}
    </main>
  );
}
