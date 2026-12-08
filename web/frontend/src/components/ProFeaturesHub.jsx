import { useEffect, useState } from "react";
import { stockgoApi } from "../services/api";
import "./ProFeaturesHub.css";

const TABS = ["Inspection", "Bulk Import", "Barcode", "CRM", "Promoted", "Branches", "Challan", "Forecast"];
const sampleCsv = "title,category,stockType,conditionGrade,batchNumber,expiryDate,totalCartons,originalWholesaleValue,askingClearancePrice,imageUrl\nNear expiry biscuits,Grocery_FMCG,Near_Expiry,Grade_A_Sealed,B-101,2027-01-19,20,60000,42000,https://example.com/lot.jpg";

export default function ProFeaturesHub({ user, showToast }) {
  const [tab, setTab] = useState("Inspection");
  const [overview, setOverview] = useState(null);
  const [inspection, setInspection] = useState({ listingId: "", photoChecked: true, expiryChecked: true, conditionChecked: true, quantityChecked: true, observedCartons: "", notes: "" });
  const [csvText, setCsvText] = useState(sampleCsv);
  const [barcode, setBarcode] = useState({ barcodeCode: "", movementType: "Stock_Out", cartons: "1", branchName: "" });
  const [crm, setCrm] = useState({ contacts: [], repeatBuyers: [] });
  const [crmForm, setCrmForm] = useState({ buyerName: "", buyerPhone: "", category: user?.shopCategory || "", followUpNote: "" });
  const [promote, setPromote] = useState({ listingId: "", days: "7" });
  const [promoted, setPromoted] = useState([]);
  const [branches, setBranches] = useState([]);
  const [staff, setStaff] = useState([]);
  const [branchForm, setBranchForm] = useState({ branchName: "", city: user?.city || "", area: "", phone: "" });
  const [staffForm, setStaffForm] = useState({ staffName: "", phone: "", role: "Sales" });
  const [proposalId, setProposalId] = useState("");
  const [challans, setChallans] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [result, setResult] = useState("");

  const load = async () => {
    try {
      setOverview(await stockgoApi.getProOverview());
      setCrm(await stockgoApi.getSellerCrm());
      setPromoted((await stockgoApi.getPromotedLots()).promotions || []);
      setBranches((await stockgoApi.getBranches()).branches || []);
      setStaff((await stockgoApi.getStaff()).staff || []);
      setChallans((await stockgoApi.getChallans()).challans || []);
      setForecast(await stockgoApi.getDemandForecast());
    } catch (error) { showToast?.(error.message, true); }
  };
  useEffect(() => { load(); }, []);
  const done = async (promise) => { try { const data = await promise; setResult(data.message || "Save ho gaya."); showToast?.(data.message || "Save ho gaya."); await load(); return data; } catch (error) { showToast?.(error.message, true); } };

  return <main className="pro-page">
    <section className="pro-hero"><p>Pro Seller Tools</p><h1>Verified, Bulk, Barcode & CRM</h1><span>Inspection badge, bulk lots, barcode stock, seller CRM, promoted lots, branches, digital challan aur AI demand forecast.</span></section>
    <div className="pro-stats">{Object.entries(overview?.overview || {}).map(([key, value]) => <div key={key}><strong>{value}</strong><span>{key}</span></div>)}</div>
    <div className="pro-tabs">{TABS.map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
    {result ? <p className="pro-result">{result}</p> : null}
    {tab === "Inspection" ? <section className="pro-card"><h2>Verified Inspection Report</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.createInspection(inspection.listingId, inspection)); }}><input placeholder="Listing ID" value={inspection.listingId} onChange={(e) => setInspection({ ...inspection, listingId: e.target.value })} /><input placeholder="Observed cartons" value={inspection.observedCartons} onChange={(e) => setInspection({ ...inspection, observedCartons: e.target.value })} /><textarea placeholder="Notes" value={inspection.notes} onChange={(e) => setInspection({ ...inspection, notes: e.target.value })} /><button>Verified badge dein</button></form></section> : null}
    {tab === "Bulk Import" ? <section className="pro-card"><h2>Bulk Import CSV</h2><textarea className="pro-csv" value={csvText} onChange={(e) => setCsvText(e.target.value)} /><button onClick={() => done(stockgoApi.bulkImportListings(csvText))}>Lots import karein</button></section> : null}
    {tab === "Barcode" ? <section className="pro-card"><h2>Barcode Stock Scan</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.scanBarcodeStock(barcode)); }}><input placeholder="Barcode / batch code" value={barcode.barcodeCode} onChange={(e) => setBarcode({ ...barcode, barcodeCode: e.target.value })} /><select value={barcode.movementType} onChange={(e) => setBarcode({ ...barcode, movementType: e.target.value })}><option>Stock_Out</option><option>Stock_In</option><option>Count_Check</option></select><input placeholder="Cartons" value={barcode.cartons} onChange={(e) => setBarcode({ ...barcode, cartons: e.target.value })} /><input placeholder="Branch" value={barcode.branchName} onChange={(e) => setBarcode({ ...barcode, branchName: e.target.value })} /><button>Stock update karein</button></form></section> : null}
    {tab === "CRM" ? <section className="pro-card"><h2>Seller CRM</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.createCrmContact(crmForm)); }}><input placeholder="Buyer name" value={crmForm.buyerName} onChange={(e) => setCrmForm({ ...crmForm, buyerName: e.target.value })} /><input placeholder="Phone" value={crmForm.buyerPhone} onChange={(e) => setCrmForm({ ...crmForm, buyerPhone: e.target.value })} /><input placeholder="Follow-up note" value={crmForm.followUpNote} onChange={(e) => setCrmForm({ ...crmForm, followUpNote: e.target.value })} /><button>Contact save karein</button></form>{crm.repeatBuyers?.map((b, i) => <article key={i} className="pro-item"><strong>{b.buyerName}</strong><p>{b.deals} deals • repeat buyer</p></article>)}{crm.contacts?.map((c) => <article key={c._id} className="pro-item"><strong>{c.buyerName}</strong><p>{c.status} • {c.followUpNote}</p></article>)}</section> : null}
    {tab === "Promoted" ? <section className="pro-card"><h2>Promoted Lots</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.promoteLot(promote.listingId, promote)); }}><input placeholder="Listing ID" value={promote.listingId} onChange={(e) => setPromote({ ...promote, listingId: e.target.value })} /><input placeholder="Days" value={promote.days} onChange={(e) => setPromote({ ...promote, days: e.target.value })} /><button>Lot promote karein</button></form>{promoted.map((p) => <article key={p._id} className="pro-item"><strong>{p.listing?.title}</strong><p>Rank {p.rank} • {new Date(p.endsAt).toLocaleDateString()}</p></article>)}</section> : null}
    {tab === "Branches" ? <section className="pro-card"><h2>Multi-Branch Staff</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.createBranch(branchForm)); }}><input placeholder="Branch name" value={branchForm.branchName} onChange={(e) => setBranchForm({ ...branchForm, branchName: e.target.value })} /><input placeholder="City" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} /><input placeholder="Area" value={branchForm.area} onChange={(e) => setBranchForm({ ...branchForm, area: e.target.value })} /><button>Branch save karein</button></form><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.createStaff(staffForm)); }}><input placeholder="Staff name" value={staffForm.staffName} onChange={(e) => setStaffForm({ ...staffForm, staffName: e.target.value })} /><input placeholder="Phone" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} /><select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}><option>Sales</option><option>Manager</option><option>Godam</option><option>Accountant</option><option>Viewer</option></select><button>Staff save karein</button></form>{branches.map((b) => <article key={b._id} className="pro-item"><strong>{b.branchName}</strong><p>{b.area}, {b.city}</p></article>)}{staff.map((s) => <article key={s._id} className="pro-item"><strong>{s.staffName}</strong><p>{s.role}</p></article>)}</section> : null}
    {tab === "Challan" ? <section className="pro-card"><h2>Digital Challan / Invoice</h2><form onSubmit={(e) => { e.preventDefault(); done(stockgoApi.createChallan(proposalId)); }}><input placeholder="Proposal ID" value={proposalId} onChange={(e) => setProposalId(e.target.value)} /><button>Challan banayein</button></form>{challans.map((c) => <article key={c._id} className="pro-item"><strong>{c.challanNumber}</strong><pre>{c.printableText}</pre><button onClick={() => window.print()}>Print / PDF</button></article>)}</section> : null}
    {tab === "Forecast" ? <section className="pro-card"><h2>AI Demand Forecast</h2><p>{forecast?.summary}</p>{forecast?.forecast?.map((f) => <article key={f.category} className="pro-item"><strong>{f.category}</strong><p>Score {f.score} • {f.trend} • Wanted {f.wantedCount} • Proposals {f.proposalCount}</p></article>)}</section> : null}
  </main>;
}
