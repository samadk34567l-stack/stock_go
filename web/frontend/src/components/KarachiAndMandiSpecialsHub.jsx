import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import "./KarachiAndMandiSpecialsHub.css";

export default function KarachiAndMandiSpecialsHub({ listings = [], onRefreshListings }) {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("port_export");
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (["port_export", "damp_weekly", "badges_sample", "booker_vouch_esg"].includes(tab)) setActiveTab(tab);
  }, [searchParams]);
  const [statusMsg, setStatusMsg] = useState("");
  const [selectedListingId, setSelectedListingId] = useState("");

  const [portLots, setPortLots] = useState([]);
  const [portForm, setPortForm] = useState({
    portTerminal: "Kemari / KPT (Karachi)",
    containerNumber: "MSCU-8841209",
    containerSize: "20ft FCL",
    totalCartonsInContainer: 1200,
    directTerminalDiscountPercent: 28,
    demurrageFreeDaysRemaining: 4
  });

  const [exportLots, setExportLots] = useState([]);
  const [exportForm, setExportForm] = useState({
    industrialZone: "SITE Industrial Area (Karachi)",
    factoryName: "Al-Karam Export Unit",
    stockGrade: "Export Overrun (A-Grade)",
    originalExportDestination: "UK / EU Retail",
    defectOrReasonNote: "Excess carton run, 100% export stitched quality",
    exportTagRemoved: true
  });

  const [dampDeals, setDampDeals] = useState([]);
  const [dampForm, setDampForm] = useState({
    damageCause: "Monsoon Rain / Roof Leak",
    outerBoxCondition: "Outer Master-Carton Damp / Stained",
    innerUnitSealIntegrity: "100% Airtight Tin / Foil / Plastic Bottle Sealed",
    extraFlashDiscountPercent: 35,
    flashHoursRemaining: 24
  });

  const [weeklyStalls, setWeeklyStalls] = useState([]);
  const [weeklyForm, setWeeklyForm] = useState({
    targetBazarType: "Itwar / Jumma Bachat Bazar Stall",
    suggestedStallPriceBand: "Rs. 100 / 150 / 200 Fixed-Price Stall",
    minMicroBundleUnits: 12,
    microBundlePricePkr: 1450,
    estimatedStallMarginPercent: 45
  });

  const [badgeForm, setBadgeForm] = useState({
    verificationType: "DRAP Medicine Registration",
    registrationNumber: "DRAP-PK-99281",
    batchNumber: "BATCH-2026-KHI",
    manufacturerName: "Getz / Abbott Pakistan",
    authorizedDistributorName: "Jodia Premier Distributors"
  });

  const [replacementForm, setReplacementForm] = useState({
    returnableWindowDays: 45,
    replacementRatioPercent: 100,
    guaranteeTerms: "100% Unsold Stock Exchangeable for Fresh Batch within 45 Days"
  });

  const [sampleQty, setSampleQty] = useState(1);

  const [bookerForm, setBookerForm] = useState({
    bookerName: "Muhammad Irfan Booker",
    bookerPhone: "0300-2211998",
    marketArea: "Jodia Bazaar / Bolton Market",
    commissionRatePercent: 0.5
  });
  const [bookerEarnings, setBookerEarnings] = useState(null);
  const [claimProposalId, setClaimProposalId] = useState("");

  const [vouchForm, setVouchForm] = useState({
    targetShopId: "",
    bazaarAssociationName: "Karachi Wholesale Grocers Association (Jodia Bazaar)",
    yearsKnownInMandi: 8,
    maxRecommendedCreditPkr: 500000,
    vouchStatement: "Pakki Mandi Party - 8 Saal se Jodia Bazaar mein barwaqt payment record."
  });
  const [vouchesList, setVouchesList] = useState([]);

  const [contractForm, setContractForm] = useState({
    supplierShopId: "",
    category: "FMCG & Grocery",
    monthlyVolumeCartons: 150,
    agreedDiscountBelowWholesalePercent: 22,
    minRemainingShelfLifeDays: 60,
    contractDurationMonths: 6,
    deliveryCity: "Karachi"
  });
  const [myContracts, setMyContracts] = useState([]);

  const [esgLedger, setEsgLedger] = useState(null);

  useEffect(() => {
    if (listings.length > 0 && !selectedListingId) {
      setSelectedListingId(listings[0]._id);
      if (listings[0]?.sellerId?._id || listings[0]?.sellerId) {
        const sId = listings[0]?.sellerId?._id || listings[0]?.sellerId;
        setVouchForm((prev) => ({ ...prev, targetShopId: sId }));
        setContractForm((prev) => ({ ...prev, supplierShopId: sId }));
      }
    }
  }, [listings, selectedListingId]);

  const loadSpecialFeeds = async () => {
    try {
      const [ports, exportsRes, damps, stalls, contractsRes, esgRes] = await Promise.all([
        api.getPortContainerLotsFeed().catch(() => ({ data: [] })),
        api.getExportLeftoverLotsFeed().catch(() => ({ data: [] })),
        api.getOuterBoxDampFlashFeed().catch(() => ({ data: [] })),
        api.getWeeklyBazarStallFeed().catch(() => ({ data: [] })),
        api.getMyStandingSupplyContracts().catch(() => ({ data: [] })),
        api.getVerifiedCarbonCreditLedger().catch(() => ({ data: null }))
      ]);
      const toArr = (obj, key) => Array.isArray(obj?.[key])
          ? obj[key]
          : Array.isArray(obj?.data)
          ? obj.data
          : [];
      setPortLots(toArr(ports, "portContainerLots"));
      setExportLots(toArr(exportsRes, "exportLeftoverLots"));
      setDampDeals(toArr(damps, "outerBoxDampDeals"));
      setWeeklyStalls(toArr(stalls, "weeklyBazarStallLots"));
      setMyContracts(toArr(contractsRes, "standingContracts"));
      setEsgLedger(esgRes?.carbonCreditLedger || esgRes?.data || null);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  useEffect(() => {
    loadSpecialFeeds();
  }, []);

  const handleRegisterPortLot = async (e) => {
    e.preventDefault();
    try {
      const res = await api.registerPortContainerDirectLot({
        listingId: selectedListingId,
        ...portForm
      });
      setStatusMsg(res.message || "Port Container Direct Lot registered!");
      loadSpecialFeeds();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleRegisterExportLot = async (e) => {
    e.preventDefault();
    try {
      const res = await api.tagExportLeftoverFactoryLot({
        listingId: selectedListingId,
        ...exportForm
      });
      setStatusMsg(res.message || "Export Leftover / B-Pair Lot tagged!");
      loadSpecialFeeds();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleRegisterDampDeal = async (e) => {
    e.preventDefault();
    try {
      const res = await api.registerOuterBoxDampFlashDeal({
        listingId: selectedListingId,
        ...dampForm
      });
      setStatusMsg(res.message || "24h Outer-Box Damp Flash Deal launched!");
      loadSpecialFeeds();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleEnrollWeeklyStall = async (e) => {
    e.preventDefault();
    try {
      const res = await api.enrollWeeklyBazarMicroLot({
        listingId: selectedListingId,
        ...weeklyForm
      });
      setStatusMsg(res.message || "Enrolled in Jumma/Itwar Bachat Bazar Stall Feed!");
      loadSpecialFeeds();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleSubmitBadge = async (e) => {
    e.preventDefault();
    try {
      const res = await api.submitDrapOrPurchaseInvoiceBadge({
        listingId: selectedListingId,
        ...badgeForm
      });
      setStatusMsg(res.message || "DRAP / PSQCA Halal & Original Purchase Invoice Badge verified!");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleIssueReplacement = async (e) => {
    e.preventDefault();
    try {
      const res = await api.issueCompanyReplacementGuarantee({
        listingId: selectedListingId,
        ...replacementForm
      });
      setStatusMsg(res.message || "Company Unsold Replacement Guarantee Parchi issued!");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleOrderSample = async () => {
    try {
      const res = await api.orderSampleTrialCarton({
        listingId: selectedListingId,
        sampleUnitsRequested: Number(sampleQty)
      });
      setStatusMsg(res.message || "1-Carton Sample Trial Order placed!");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleTagBooker = async (e) => {
    e.preventDefault();
    try {
      const res = await api.tagListingWithOrderBooker({
        listingId: selectedListingId,
        ...bookerForm
      });
      setStatusMsg(res.message || "Mandi Order-Booker 0.5% Commission tagged!");
      const ledgerRes = await api.getBookerCommissionLedger(bookerForm.bookerPhone);
      setBookerEarnings(ledgerRes.data || null);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleClaimBookerCommission = async (e) => {
    e.preventDefault();
    try {
      const res = await api.claimOrderBookerDealCommission(claimProposalId.trim());
      setStatusMsg(res.message || "Order-Booker commission claim ho gaya!");
      const ledgerRes = await api.getBookerCommissionLedger(bookerForm.bookerPhone).catch(() => null);
      if (ledgerRes) setBookerEarnings(ledgerRes);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleGiveVouch = async (e) => {
    e.preventDefault();
    try {
      const res = await api.giveMandiZimanatVouch(vouchForm);
      setStatusMsg(res.message || "Pakki Mandi Party Zimanat Vouch recorded!");
      if (vouchForm.targetShopId) {
        const vRes = await api.getShopMandiZimanatVouches(vouchForm.targetShopId);
        setVouchesList(vRes.data?.vouches || []);
      }
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleCreateContract = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createStandingSupplyContract(contractForm);
      setStatusMsg(res.message || "Bachat-Mart Monthly Standing Supply Contract created!");
      loadSpecialFeeds();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleExportCsv = async () => {
    try {
      const csvText = await api.exportInventoryCsv();
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "stockgo-inventory-export.csv";
      a.click();
      setStatusMsg("Inventory CSV exported successfully!");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="kms-container">
      <div className="kms-header">
        <div>
          <span className="kms-badge"> KARACHI PORT, EXPORT LEFTOVERS, DRAP BADGES & MANDI TRUST HUB</span>
          <h2>Port Terminal Lots, Export Overruns, Monsoon Deals & Mandi Zimanat</h2>
          <p> Kemari/Port Qasim Container Clearance, SITE/Faisalabad Export Leftovers, DRAP/Halal Badges, Sample Cartons & Booker Incentives
          </p>
        </div>
        <div className="kms-header-actions">
          <select
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            style={{ background: "#ffffff", color: "#0f172a", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "8px 12px" }}
          > {listings.map((item) => (
              <option key={item._id} value={item._id}> Target Lot: {item.title} (Rs. {Number(item.liquidationPrice || 0).toLocaleString()})
              </option> ))}
          </select>
          <button className="kms-btn secondary"onClick={handleExportCsv}> Export Inventory CSV
          </button>
        </div>
      </div> {statusMsg && <div className="kms-status-banner"> {statusMsg}</div>}

      <div className="kms-tabs">
        <button
          className={`kms-tab-btn ${activeTab === "port_export" ? "active" : ""}`}
          onClick={() => setActiveTab("port_export")}
        > Kemari Port Containers & SITE Export Leftovers
        </button>
        <button
          className={`kms-tab-btn ${activeTab === "damp_weekly" ? "active" : ""}`}
          onClick={() => setActiveTab("damp_weekly")}
        > Outer-Box Damp 24h Flash & Jumma/Itwar Stall Lots
        </button>
        <button
          className={`kms-tab-btn ${activeTab === "badges_sample" ? "active" : ""}`}
          onClick={() => setActiveTab("badges_sample")}
        > DRAP/Halal Badge, Replacement Parchi & 1-Carton Sample
        </button>
        <button
          className={`kms-tab-btn ${activeTab === "booker_vouch_esg" ? "active" : ""}`}
          onClick={() => setActiveTab("booker_vouch_esg")}
        > Booker 0.5%, Mandi Zimanat, Standing Contract & ESG Carbon
        </button>
      </div> {activeTab === "port_export" && (
        <div className="kms-grid-two">
          <div className="kms-panel">
            <h3> Kemari / Port Qasim / Dry-Port Direct Container Lot</h3>
            <p>Beat heavy port demurrage by liquidating full or partial 20ft/40ft FCL containers direct from port terminal</p>
            <form className="kms-form"onSubmit={handleRegisterPortLot}>
              <select
                value={portForm.portTerminal}
                onChange={(e) => setPortForm({ ...portForm, portTerminal: e.target.value })}
              >
                <option value="Kemari / KPT (Karachi)">Kemari / KPT (Karachi)</option>
                <option value="Port Qasim (Bin Qasim Karachi)">Port Qasim (Bin Qasim Karachi)</option>
                <option value="Lahore Dry Port (Mughalpura / Prem Nagar)">Lahore Dry Port</option>
                <option value="Faisalabad Dry Port">Faisalabad Dry Port</option>
              </select>
              <input
                type="text" placeholder="Container No (e.g. MSCU-8841209)"value={portForm.containerNumber}
                onChange={(e) => setPortForm({ ...portForm, containerNumber: e.target.value })}
              />
              <select
                value={portForm.containerSize}
                onChange={(e) => setPortForm({ ...portForm, containerSize: e.target.value })}
              >
                <option value="20ft FCL">20ft FCL</option>
                <option value="40ft High-Cube FCL">40ft High-Cube FCL</option>
                <option value="LCL Bonded Warehouse Lot">LCL Bonded Warehouse Lot</option>
              </select>
              <input
                type="number" placeholder="Total Cartons"value={portForm.totalCartonsInContainer}
                onChange={(e) => setPortForm({ ...portForm, totalCartonsInContainer: Number(e.target.value) })}
              />
              <button type="submit" className="kms-btn"> Register Port Container Lot
              </button>
            </form>

            <div className="kms-list"> {portLots.map((lot) => (
                <div key={lot._id} className="kms-item">
                  <div>
                    <strong>{lot.portTerminal} — {lot.containerNumber}</strong>
                    <span>{lot.containerSize} • {lot.totalCartonsInContainer} Cartons • {lot.demurrageFreeDaysRemaining} Free Days Left</span>
                  </div>
                  <span className="kms-tag">-{lot.directTerminalDiscountPercent}% Terminal Off</span>
                </div> ))}
            </div>
          </div>

          <div className="kms-panel">
            <h3> SITE / Korangi / Faisalabad Export-Leftover & B-Pair Vault</h3>
            <p>Liquidate cancelled export garments, towel bales, hosiery, and footwear B-pairs directly to regional wholesalers</p>
            <form className="kms-form"onSubmit={handleRegisterExportLot}>
              <select
                value={exportForm.industrialZone}
                onChange={(e) => setExportForm({ ...exportForm, industrialZone: e.target.value })}
              >
                <option value="SITE Industrial Area (Karachi)">SITE Industrial Area (Karachi)</option>
                <option value="Korangi Industrial Area (Karachi)">Korangi Industrial Area (Karachi)</option>
                <option value="Faisalabad Khurrianwala Textile Zone">Faisalabad Textile Zone</option>
                <option value="Sialkot Export Zone">Sialkot Export Zone</option>
              </select>
              <input
                type="text" placeholder="Factory / Mill Name"value={exportForm.factoryName}
                onChange={(e) => setExportForm({ ...exportForm, factoryName: e.target.value })}
              />
              <select
                value={exportForm.stockGrade}
                onChange={(e) => setExportForm({ ...exportForm, stockGrade: e.target.value })}
              >
                <option value="Export Overrun (A-Grade)">Export Overrun (A-Grade)</option>
                <option value="Minor Stitch / Shade B-Grade">Minor Stitch / Shade B-Grade</option>
                <option value="Cancelled Container Order">Cancelled Container Order</option>
              </select>
              <input
                type="text" placeholder="Original Export Destination"value={exportForm.originalExportDestination}
                onChange={(e) => setExportForm({ ...exportForm, originalExportDestination: e.target.value })}
              />
              <button type="submit" className="kms-btn"> Tag Export-Leftover Lot
              </button>
            </form>

            <div className="kms-list"> {exportLots.map((el) => (
                <div key={el._id} className="kms-item">
                  <div>
                    <strong>{el.factoryName} ({el.industrialZone})</strong>
                    <span>{el.stockGrade} • Dest: {el.originalExportDestination}</span>
                  </div>
                  <span className="kms-tag">Export Surplus</span>
                </div> ))}
            </div>
          </div>
        </div> )}

      {activeTab === "damp_weekly" && (
        <div className="kms-grid-two">
          <div className="kms-panel">
            <h3> Outer-Gatta Damp, Inside 100% Sealed (24h Monsoon Flash)</h3>
            <p>Monsoon / basement humidity stained outer cardboard master-cartons where inner tins/bottles/packs are 100% intact</p>
            <form className="kms-form"onSubmit={handleRegisterDampDeal}>
              <input
                type="text" placeholder="Cause (Monsoon / AC Leak)"value={dampForm.damageCause}
                onChange={(e) => setDampForm({ ...dampForm, damageCause: e.target.value })}
              />
              <input
                type="text" placeholder="Inner Seal Integrity"value={dampForm.innerUnitSealIntegrity}
                onChange={(e) => setDampForm({ ...dampForm, innerUnitSealIntegrity: e.target.value })}
              />
              <input
                type="number" placeholder="Extra Flash Discount %"value={dampForm.extraFlashDiscountPercent}
                onChange={(e) => setDampForm({ ...dampForm, extraFlashDiscountPercent: Number(e.target.value) })}
              />
              <button type="submit" className="kms-btn"> Launch 24h Damp-Box Flash Deal
              </button>
            </form>

            <div className="kms-list"> {dampDeals.map((dd) => (
                <div key={dd._id} className="kms-item">
                  <div>
                    <strong>{dd.damageCause} — {dd.innerUnitSealIntegrity}</strong>
                    <span>Outer Box: {dd.outerBoxCondition}</span>
                  </div>
                  <span className="kms-tag">-{dd.extraFlashDiscountPercent}% Flash</span>
                </div> ))}
            </div>
          </div>

          <div className="kms-panel">
            <h3> Jumma / Itwar Bachat Bazar & 100-Rupee Stall Micro-Lots</h3>
            <p>Break bulk godam stock into high-margin micro-bundles for weekly Sunday/Friday bazar stall vendors</p>
            <form className="kms-form"onSubmit={handleEnrollWeeklyStall}>
              <select
                value={weeklyForm.targetBazarType}
                onChange={(e) => setWeeklyForm({ ...weeklyForm, targetBazarType: e.target.value })}
              >
                <option value="Itwar / Jumma Bachat Bazar Stall">Itwar / Jumma Bachat Bazar Stall</option>
                <option value="Rs. 100 / 250 One-Dollar Discount Shop">Rs. 100 / 250 Discount Shop</option>
                <option value="Pathan / Rehri Cash Hawker Bundle">Rehri Cash Hawker Bundle</option>
              </select>
              <input
                type="number" placeholder="Micro-Bundle Units"value={weeklyForm.minMicroBundleUnits}
                onChange={(e) => setWeeklyForm({ ...weeklyForm, minMicroBundleUnits: Number(e.target.value) })}
              />
              <input
                type="number" placeholder="Bundle Price (PKR)"value={weeklyForm.microBundlePricePkr}
                onChange={(e) => setWeeklyForm({ ...weeklyForm, microBundlePricePkr: Number(e.target.value) })}
              />
              <button type="submit" className="kms-btn"> Enroll Weekly Bazar Stall Lot
              </button>
            </form>

            <div className="kms-list"> {weeklyStalls.map((ws) => (
                <div key={ws._id} className="kms-item">
                  <div>
                    <strong>{ws.targetBazarType}</strong>
                    <span>{ws.minMicroBundleUnits} Units Bundle @ Rs. {Number(ws.microBundlePricePkr || 0).toLocaleString()}</span>
                  </div>
                  <span className="kms-tag">+{ws.estimatedStallMarginPercent}% Stall Margin</span>
                </div> ))}
            </div>
          </div>
        </div> )}

      {activeTab === "badges_sample" && (
        <div className="kms-grid-two">
          <div className="kms-panel">
            <h3> DRAP Medicine, PSQCA Halal & Original Distributor Invoice Badge</h3>
            <p>Eliminate counterfeit fears in wholesale trading by attaching DRAP reg #, Halal cert, and distributor purchase bill</p>
            <form className="kms-form"onSubmit={handleSubmitBadge}>
              <select
                value={badgeForm.verificationType}
                onChange={(e) => setBadgeForm({ ...badgeForm, verificationType: e.target.value })}
              >
                <option value="DRAP Medicine Registration">DRAP Medicine Registration</option>
                <option value="PSQCA / Punjab Food Authority Halal">PSQCA / PFA Halal Certified</option>
                <option value="Authorized Distributor Original Purchase Bill">Original Distributor Purchase Invoice</option>
              </select>
              <input
                type="text" placeholder="Reg / Invoice Number"value={badgeForm.registrationNumber}
                onChange={(e) => setBadgeForm({ ...badgeForm, registrationNumber: e.target.value })}
              />
              <input
                type="text" placeholder="Batch Number"value={badgeForm.batchNumber}
                onChange={(e) => setBadgeForm({ ...badgeForm, batchNumber: e.target.value })}
              />
              <input
                type="text" placeholder="Manufacturer / Principal"value={badgeForm.manufacturerName}
                onChange={(e) => setBadgeForm({ ...badgeForm, manufacturerName: e.target.value })}
              />
              <button type="submit" className="kms-btn"> Verify DRAP / Halal / Invoice Badge
              </button>
            </form>

            <hr style={{ borderColor: "#1e293b", width: "100%" }} />

            <h3> 1-Carton "Sample Pehle, Bulk Baad Mein"Trial Order</h3>
            <p>Allow sceptical outstation or local buyers to order 1 sample carton before locking a 500-carton bulk deal</p>
            <div className="kms-form">
              <input
                type="number" min="1" max="5" value={sampleQty}
                onChange={(e) => setSampleQty(e.target.value)}
                placeholder="Sample Cartons (1-5)"
              />
              <button type="button" className="kms-btn secondary"onClick={handleOrderSample}> Order 1-Carton Sample Trial
              </button>
            </div>
          </div>

          <div className="kms-panel">
            <h3> Company "Wapsi / Replacement Parchi"Guarantee</h3>
            <p>Issue an official digital distributor replacement note guaranteeing exchange if near-expiry stock remains unsold</p>
            <form className="kms-form"onSubmit={handleIssueReplacement}>
              <input
                type="number" placeholder="Return Window (Days)"value={replacementForm.returnableWindowDays}
                onChange={(e) => setReplacementForm({ ...replacementForm, returnableWindowDays: Number(e.target.value) })}
              />
              <input
                type="number" placeholder="Replacement Ratio %"value={replacementForm.replacementRatioPercent}
                onChange={(e) => setReplacementForm({ ...replacementForm, replacementRatioPercent: Number(e.target.value) })}
              />
              <input
                type="text" placeholder="Guarantee Terms"value={replacementForm.guaranteeTerms}
                onChange={(e) => setReplacementForm({ ...replacementForm, guaranteeTerms: e.target.value })}
              />
              <button type="submit" className="kms-btn"> Issue Replacement Guarantee Parchi
              </button>
            </form>
          </div>
        </div> )}

      {activeTab === "booker_vouch_esg" && (
        <div className="kms-grid-two">
          <div className="kms-panel">
            <h3> Mandi Order-Booker & Salesman 0.5% Finder Commission</h3>
            <p>Empower field salesmen & market order-bookers in Jodia Bazaar / Akbari Mandi to refer dead-stock lots and earn 0.5%</p>
            <form className="kms-form"onSubmit={handleTagBooker}>
              <input
                type="text" placeholder="Order-Booker Name"value={bookerForm.bookerName}
                onChange={(e) => setBookerForm({ ...bookerForm, bookerName: e.target.value })}
              />
              <input
                type="text" placeholder="Booker JazzCash/EasyPaisa Phone"value={bookerForm.bookerPhone}
                onChange={(e) => setBookerForm({ ...bookerForm, bookerPhone: e.target.value })}
              />
              <input
                type="text" placeholder="Mandi Beat / Market Area"value={bookerForm.marketArea}
                onChange={(e) => setBookerForm({ ...bookerForm, marketArea: e.target.value })}
              />
              <button type="submit" className="kms-btn"> Tag Booker 0.5% Commission
              </button>
            </form> {bookerEarnings && (
              <div className="kms-item">
                <div>
                  <strong>Booker Ledger: {bookerForm.bookerName}</strong>
                  <span>Tagged Lots: {bookerEarnings.taggedLotsCount ?? bookerEarnings.bookerCommissionRecords?.length ?? 0} • Earned: Rs. {Number(bookerEarnings.totalEarnedPKR || 0).toLocaleString()}</span>
                </div>
                <span className="kms-tag">0.5% Active</span>
              </div> )}
            <form className="kms-form" onSubmit={handleClaimBookerCommission}>
              <input
                type="text" placeholder="Completed Deal Proposal ID" value={claimProposalId}
                onChange={(e) => setClaimProposalId(e.target.value)}
              />
              <button type="submit" className="kms-btn secondary"> Claim Booker Commission
              </button>
            </form>

            <hr style={{ borderColor: "#1e293b", width: "100%" }} />

            <h3> "Pakki Mandi Party"2-Tajir Zimanat (Peer Vouching)</h3>
            <p>Endorse a fellow wholesale trader's market reputation for Murabaha credit and high-value barter deals</p>
            <form className="kms-form"onSubmit={handleGiveVouch}>
              <input
                type="text" placeholder="Target Shop User ID"value={vouchForm.targetShopId}
                onChange={(e) => setVouchForm({ ...vouchForm, targetShopId: e.target.value })}
              />
              <input
                type="text" placeholder="Market Anjuman / Association"value={vouchForm.bazaarAssociationName}
                onChange={(e) => setVouchForm({ ...vouchForm, bazaarAssociationName: e.target.value })}
              />
              <input
                type="number" placeholder="Years Known in Mandi"value={vouchForm.yearsKnownInMandi}
                onChange={(e) => setVouchForm({ ...vouchForm, yearsKnownInMandi: Number(e.target.value) })}
              />
              <button type="submit" className="kms-btn secondary"> Record Pakki Mandi Party Zimanat
              </button>
            </form> {vouchesList.length > 0 && (
              <div className="kms-list"> {vouchesList.map((v) => (
                  <div key={v._id} className="kms-item">
                    <div>
                      <strong>{v.bazaarAssociationName}</strong>
                      <span>{v.vouchStatement} ({v.yearsKnownInMandi} yrs)</span>
                    </div>
                    <span className="kms-tag">Verified Zimanat</span>
                  </div> ))}
              </div> )}
          </div>

          <div className="kms-panel">
            <h3> Bachat-Mart Monthly Standing Supply Contract</h3>
            <p>Automate recurring monthly near-expiry & surplus deliveries from distributors to discount marts & canteen chains</p>
            <form className="kms-form"onSubmit={handleCreateContract}>
              <input
                type="text" placeholder="Supplier Shop ID"value={contractForm.supplierShopId}
                onChange={(e) => setContractForm({ ...contractForm, supplierShopId: e.target.value })}
              />
              <input
                type="text" placeholder="Category (e.g. FMCG & Grocery)"value={contractForm.category}
                onChange={(e) => setContractForm({ ...contractForm, category: e.target.value })}
              />
              <input
                type="number" placeholder="Monthly Cartons"value={contractForm.monthlyVolumeCartons}
                onChange={(e) => setContractForm({ ...contractForm, monthlyVolumeCartons: Number(e.target.value) })}
              />
              <input
                type="number" placeholder="Agreed Discount %"value={contractForm.agreedDiscountBelowWholesalePercent}
                onChange={(e) => setContractForm({ ...contractForm, agreedDiscountBelowWholesalePercent: Number(e.target.value) })}
              />
              <button type="submit" className="kms-btn"> Create Standing Supply Contract
              </button>
            </form>
            <div className="kms-list"> {myContracts.map((c) => (
                <div key={c._id} className="kms-item">
                  <div>
                    <strong>{c.category} — {c.monthlyVolumeCartons} Cartons/Mo</strong>
                    <span>-{c.agreedDiscountBelowWholesalePercent}% Below Wholesale • {c.contractDurationMonths} Months</span>
                  </div>
                  <span className="kms-tag">{c.status}</span>
                </div> ))}
            </div>

            <hr style={{ borderColor: "#1e293b", width: "100%" }} />

            <h3> Verified Scope-3 Carbon Credit & Waste-Diversion ESG Ledger</h3> {esgLedger ? (
              <div className="kms-item">
                <div>
                  <strong>CO2e Emissions Prevented: {esgLedger.co2eTonnesPrevented || 0} Metric Tonnes</strong>
                  <span>Units Saved from Landfill: {esgLedger.totalUnitsDivertedFromLandfill || 0} • Carbon Credit Value: ${esgLedger.estimatedCarbonCreditUsd || 0}</span>
                </div>
                <span className="kms-tag">ISO-14064 Ready</span>
              </div> ) : (
              <p>Complete liquidation transactions to accrue verified Scope-3 Carbon Credits.</p> )}
          </div>
        </div> )}
    </div> );
}

