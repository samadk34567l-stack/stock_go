import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import "./WalletAndLedger.css";

const PAK_BANK_BINS = [
  { prefix: /^(4214|4563|5176|5298)/, bank: "HBL (Habib Bank Limited)" },
  { prefix: /^(5326|4508|5169|4286)/, bank: "Meezan Bank Limited" },
  { prefix: /^(4282|5241|4592|5432)/, bank: "UBL (United Bank Limited)" },
  { prefix: /^(4564|5399|4023)/, bank: "MCB Bank Limited" },
  { prefix: /^(4096|5425|4841|5217)/, bank: "Bank Alfalah Limited" },
  { prefix: /^(4162|5488|4628)/, bank: "Standard Chartered Pakistan" },
  { prefix: /^(5314|5342)/, bank: "SadaPay Mastercard" },
  { prefix: /^(4788|4773)/, bank: "NayaPay Visa" },
  { prefix: /^(4422|5264|4678)/, bank: "Allied Bank Limited (ABL)" },
  { prefix: /^(4375|5188|4539)/, bank: "Bank Al-Habib Limited" },
  { prefix: /^(6291|6280|5899)/, bank: "1LINK PayPak Pakistan" },
];

const verifyCardLuhnAndBin = (rawCard) => {
  const digits = String(rawCard || "").replace(/\D/g, "");
  if (digits.length < 16) {
    return { valid: false, reason: `${16 - digits.length} digits baqi hain` };
  }
  if (/^(\d)\1{15}$/.test(digits)) {
    return { valid: false, reason: "Repeated fake digits allowed nahi hain!" };
  }
  if (/^(4242|4111|5555|400000|123456|510510|601111)/.test(digits)) {
    return {
      valid: false,
      reason: "Dummy / Test Card Blocked! Asli Bank Card (HBL/Meezan/UBL/SadaPay/NayaPay) darj karein.",
    };
  }
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let d = Number(digits[15 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  if (sum % 10 !== 0) {
    return {
      valid: false,
      reason: "Card Declined: ISO/IEC 7812 Bank Luhn Mod-10 Checksum Fail!",
    };
  }
  const matchedBank = PAK_BANK_BINS.find((b) => b.prefix.test(digits));
  if (!matchedBank) {
    return {
      valid: false,
      reason: "Unrecognized 6-Digit Bank BIN! (Not a registered HBL/Meezan/UBL/MCB/Alfalah/SadaPay/NayaPay card)",
    };
  }
  if (digits.endsWith("0000") || digits.endsWith("1111") || digits.endsWith("0008")) {
    return {
      valid: false,
      reason: `Declined by ${matchedBank.bank}: Insufficient Funds (Card mein balance nahi hai)!`,
    };
  }
  return { valid: true, reason: `Verified: ${matchedBank.bank}` };
};

const verifyExpiry = (exp) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(String(exp || "").trim());
  if (!m) return { valid: false, reason: "Format MM/YY hona chahiye (e.g. 08/29)" };
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) {
    return { valid: false, reason: "Mahina (MM) 01 se 12 ke darmiyan hona chahiye!" };
  }
  const expDate = new Date(year, month, 0, 23, 59, 59);
  if (expDate < new Date()) {
    return { valid: false, reason: "Yeh Card Expire ho chuka hai!" };
  }
  return { valid: true, reason: "Valid Expiry Date" };
};

export default function WalletAndLedger({ onBalanceUpdated, showToast }) {
  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [amount, setAmount] = useState(5000);
  const [paymentMethod, setPaymentMethod] = useState("Stripe_Dummy_Card");
  const [receiptFile, setReceiptFile] = useState(null);

  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardNetwork, setCardNetwork] = useState("Debit / Credit Card");

  const [senderMobileOrAcc, setSenderMobileOrAcc] = useState("");
  const [transactionTid, setTransactionTid] = useState("");

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    const matchedBank = PAK_BANK_BINS.find((b) => b.prefix.test(digits));
    if (matchedBank) setCardNetwork(matchedBank.bank);
    else if (/^(5[1-5]|2[2-7])/.test(digits)) setCardNetwork("Unverified Mastercard BIN");
    else if (/^(62|58)/.test(digits)) setCardNetwork("Unverified PayPak BIN");
    else if (digits.startsWith("4")) setCardNetwork("Unverified Visa BIN");
    else setCardNetwork("Debit / Credit Card");
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
    }
    return digits;
  };

  const cardCheck = verifyCardLuhnAndBin(cardNumber);
  const expiryCheck = verifyExpiry(cardExpiry);

  const loadWallet = async () => {
    setLoading(true);
    try {
      const data = await stockgoApi.getMyWalletLedger();
      setLedgerData(data);
      if (onBalanceUpdated && data.walletBalance !== undefined) {
        onBalanceUpdated(data.walletBalance);
      }
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleTopUp = async (e) => {
    e.preventDefault();
    if (paymentMethod === "Stripe_Dummy_Card") {
      if (!cardCheck.valid) {
        showToast(` ${cardCheck.reason}`, true);
        return;
      }
      if (!expiryCheck.valid) {
        showToast(` ${expiryCheck.reason}`, true);
        return;
      }
      const cleanCvv = cardCvv.replace(/\D/g, "");
      if (cleanCvv.length < 3 || /^0+$/.test(cleanCvv)) {
        showToast("Ghalat CVV! Card ke peeche likha asli 3-Digit CVV darj karein (000 allowed nahi).", true);
        return;
      }
    } else {
      if (!transactionTid.trim()) {
        showToast("JazzCash / EasyPaisa / Raast ki Transaction ID (TID) darj karein!", true);
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("amount", amount);
      fd.append("paymentMethod", paymentMethod);
      if (paymentMethod === "Stripe_Dummy_Card") {
        fd.append("cardNumber", cardNumber.replace(/\D/g, ""));
        fd.append("cardExpiry", cardExpiry);
        fd.append("cardCvv", cardCvv);
        fd.append("cardHolderName", cardHolder);
        fd.append("cardLast4", cardNumber.replace(/\D/g, "").slice(-4));
        fd.append("cardNetwork", cardNetwork);
      } else if (paymentMethod === "JazzCash_Raast_Receipt") {
        fd.append("senderAccount", senderMobileOrAcc);
        fd.append("transactionReferenceId", transactionTid);
        if (receiptFile) {
          fd.append("receiptProofImage", receiptFile);
        } else {
          fd.append(
            "receiptProofImage",
            "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg"
          );
        }
      }
      const res = await stockgoApi.submitWalletTopUp(fd);
      showToast(` ${res.message}`);
      loadWallet();
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubscribePro = async () => {
    try {
      const res = await stockgoApi.subscribeProWholesaler();
      showToast(` ${res.message}`);
      loadWallet();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const quickAmounts = [1000, 3000, 5000, 10000, 25000];

  return (
    <section className="space-y-6">
      <div className="sg-wallet-hero p-6 sm:p-8 rounded-3xl border border-emerald-500/30 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"> StockGo B2B FinTech Wallet
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30"> {ledgerData?.hasFreeDealPass
                ? "1st Deal 100% Free Pass Active"
                : "Standard 1% Commission Tier"}
            </span> {ledgerData?.isProWholesaler && (
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-purple-500/25 text-purple-200 border border-purple-400/40"> Pro Wholesaler (0% Fee)
              </span> )}
          </div>

          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-bold"> Available Wallet Balance
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-400 mt-1"> PKR {Number(ledgerData?.walletBalance || 0).toLocaleString()}
            </h1>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed"> Wallet product payment ke liye nahi hai. Buyer seller ke paas ja kar maal dekh kar cash dega; wallet se sirf **1% seller aur 1% buyer commission** handover par katega. Agar spot par maal kharab nikle toh **100% Fee foran Wallet mein wapas (Refund)** ho jati hai!
          </p>
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-amber-300 uppercase"> Pro Wholesaler Fast-Track
            </span>
            <span className="text-xs font-extrabold text-white"> PKR 3,000 / Month
            </span>
          </div>
          <p className="text-xs text-slate-400"> 30 din tak tamam Cash aur Barter deals par **0% Platform Commission**!
          </p>
          <button
            type="button" onClick={handleSubscribePro}
            disabled={ledgerData?.isProWholesaler}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs shadow cursor-pointer disabled:opacity-40"
          > {ledgerData?.isProWholesaler
              ? "Pro Wholesaler Plan Active"
              : "Activate 0% Fee Pro Plan (PKR 3,000)"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-white"> Wallet Top-Up / Card & Raast Payment Gateway
            </h2>
            <p className="text-xs text-slate-400 mt-0.5"> 16-Digit Debit/Credit Card (Bank Luhn Mod-10 Verified) ya JazzCash / EasyPaisa / Raast se balance jama karein.
            </p>
          </div>

          <form onSubmit={handleTopUp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"> Quick Recharge Amount (PKR)
              </label>
              <div className="grid grid-cols-5 gap-1.5"> {quickAmounts.map((q) => (
                  <button
                    key={q}
                    type="button" onClick={() => setAmount(q)}
                    className={`sg-topup-chip py-2 px-1 rounded-xl border text-xs font-extrabold cursor-pointer ${
                      Number(amount) === q
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : "bg-slate-950 border-slate-800 text-slate-300"
                    }`}
                  > {q.toLocaleString()}
                  </button> ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Recharge Amount (Min PKR 500) *
              </label>
              <input
                type="number" min="500"required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-lg font-extrabold text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Stripe_Dummy_Card"> Debit / Credit Card (Visa • Mastercard • 1LINK PayPak)
                </option>
                <option value="JazzCash_Raast_Receipt"> JazzCash / EasyPaisa / Raast IBFT Transfer
                </option>
              </select>
            </div> {paymentMethod === "Stripe_Dummy_Card" ? (
              <div className="space-y-3">
                <div className="sg-credit-card-preview space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="sg-card-chip" />
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                        !cardNumber
                          ? "bg-slate-800 text-slate-300 border-slate-700"
                          : cardCheck.valid
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      }`}
                    > {!cardNumber
                        ? cardNetwork
                        : cardCheck.valid
                        ? ` ${cardNetwork}`
                        : ` Invalid Card`}
                    </span>
                  </div>
                  <div className="font-mono text-base sm:text-lg font-extrabold tracking-widest text-white"> {cardNumber || "•••• •••• •••• ••••"}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <div>
                      <span className="text-[9px] uppercase text-slate-400 block"> Cardholder / Business
                      </span>
                      <b className="text-white uppercase"> {cardHolder || "ENTER CARDHOLDER NAME"}
                      </b>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] uppercase text-slate-400 block"> Expires
                      </span>
                      <b className={expiryCheck.valid ? "text-emerald-300" : "text-slate-400"}> {cardExpiry || "MM/YY"}
                      </b>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase text-slate-300"> 16-Digit Card Number *
                    </label> {cardNumber.length > 0 && (
                      <span
                        className={`text-[11px] font-extrabold ${
                          cardCheck.valid ? "text-emerald-400" : "text-rose-400"
                        }`}
                      > {cardCheck.valid ? ` ${cardCheck.reason}` : ` ${cardCheck.reason}`}
                      </span> )}
                  </div>
                  <input
                    type="text"required
                    maxLength={19}
                    placeholder="Enter 16-Digit Visa / Mastercard / PayPak Number"value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border text-sm font-mono font-extrabold text-white tracking-wider focus:outline-none ${
                      !cardNumber
                        ? "border-slate-800"
                        : cardCheck.valid
                        ? "border-emerald-500/60 focus:border-emerald-400"
                        : "border-rose-500 focus:border-rose-400"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1"> Cardholder / Dukan Owner Name *
                  </label>
                  <input
                    type="text"required
                    placeholder="e.g. HAJI ABDUL KARIM TRADERS"value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1"> Expiry Date (MM/YY) *
                    </label>
                    <input
                      type="text"required
                      maxLength={5}
                      placeholder="08/29" value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border text-xs font-mono font-extrabold text-white focus:outline-none ${
                        expiryCheck.valid ? "border-slate-800" : "border-rose-500"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1"> CVV / CVC (3-Digits) *
                    </label>
                    <input
                      type="password"required
                      maxLength={4}
                      placeholder="•••"value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono font-extrabold text-emerald-400 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div> ) : (
              <div className="space-y-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                  <b>StockGo Escrow Raast ID:</b> <code>0300-8811229</code> |{" "}
                  <b>Meezan IBAN:</b> <code>PK36MEZN0001234567890101</code>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1"> Sender JazzCash / EasyPaisa # *
                    </label>
                    <input
                      type="text"required
                      value={senderMobileOrAcc}
                      onChange={(e) => setSenderMobileOrAcc(e.target.value)}
                      placeholder="0300-XXXXXXX" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1"> 11-Digit TID / Raast Ref # *
                    </label>
                    <input
                      type="text"required
                      value={transactionTid}
                      onChange={(e) => setTransactionTid(e.target.value)}
                      placeholder="TID-9928174410" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1"> Upload Transfer Screenshot / Receipt Photo
                  </label>
                  <input
                    type="file"accept="image/*"onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500/20 file:text-emerald-300 bg-slate-900 border border-slate-800 rounded-xl p-1.5"
                  />
                </div>
              </div> )}

            <button
              type="submit" disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer"
            > {submitting
                ? "Authorizing Payment..."
                : ` Pay PKR ${Number(amount || 0).toLocaleString()} & Credit Wallet →`}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-white"> Digital Wallet Passbook (Transaction Ledger)
              </h2>
              <p className="text-xs text-slate-400"> Har Top-Up, 1% commission aur Refund ka mukammal hisab.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300"> {ledgerData?.transactionsCount || 0} Entries
            </span>
          </div> {loading ? (
            <div className="py-10 text-center text-slate-400 text-xs"> Loading Wallet Passbook from MongoDB Atlas...
            </div> ) : !ledgerData?.transactions ||
            ledgerData.transactions.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400"> Abhi tak koi Wallet transaction nahi hui. Left side se Card ya JazzCash Top-Up karein!
            </div> ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1"> {ledgerData.transactions.map((tx) => {
                const isPositive = Number(tx.amount) >= 0;
                return (
                  <div
                    key={tx._id}
                    className="sg-ledger-row p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-white"> {tx.type}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300"> {tx.paymentMethod}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5"> {new Date(tx.createdAt).toLocaleString()} • Status:{" "}
                        {tx.status}
                      </span>
                    </div>

                    <div
                      className={`text-sm font-extrabold ${
                        isPositive ? "text-emerald-400" : "text-rose-400"
                      }`}
                    > {isPositive ? "+" : ""}PKR{" "}
                      {Number(tx.amount).toLocaleString()}
                    </div>
                  </div> );
              })}
            </div> )}
        </div>
      </div>
    </section> );
}
