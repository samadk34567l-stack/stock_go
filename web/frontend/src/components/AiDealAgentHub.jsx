import { useEffect, useState } from "react";
import { api } from "../services/api";
import "./AiDealAgentHub.css";

export default function AiDealAgentHub({ user, showToast }) {
  const [status, setStatus] = useState(null);
  const [plan, setPlan] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [draft, setDraft] = useState("");
  const [suite, setSuite] = useState(null);
  const [agentResult, setAgentResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const s = await api.getAiDealAgentStatus();
      setStatus(s);
      if (s.paidAccess) { setPlan(await api.getAiDailyPlan()); setSuite(await api.getAiAgentSuite()); }
    } catch (error) {
      showToast?.(error.message || "AI Deal Agent load nahi ho saka");
    }
  };

  useEffect(() => { load(); }, []);

  const ask = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const data = await api.askAiDealAgent(question.trim());
      setAnswer(data.answer);
    } catch (error) { showToast?.(error.message); }
    setLoading(false);
  };

  const runAgent = async (agentId) => {
    setLoading(true);
    try { setAgentResult(await api.runAiAgent(agentId, question)); } catch (error) { showToast?.(error.message); }
    setLoading(false);
  };

  const makeDraft = async () => {
    setLoading(true);
    try {
      const data = await api.createAiNegotiationDraft({ buyerName: "Bhai" });
      setDraft(data.draft);
    } catch (error) { showToast?.(error.message); }
    setLoading(false);
  };

  return (
    <section className="ai-agent-page">
      <div className="ai-agent-hero">
        <p>Paid Feature</p>
        <h1>AI Deal Agent</h1>
        <span>Digital munshi: stock priority, near-expiry rescue, price advice, buyer/barter match aur negotiation draft.</span>
        <strong>{status?.paidAccess ? "Paid access active" : "Paid plan required"} · {status?.provider?.mode || "checking"}</strong>
      </div>

      {!status?.paidAccess ? (
        <div className="ai-agent-card"><h2>Paid users ke liye</h2><p>Free plan par AI Deal Agent band hai. Pro/VIP plan activate karein, phir AI aap ke lots par daily plan banayega.</p></div>
      ) : (
        <>
          <div className="ai-agent-card"><h2>Aaj ka AI Plan</h2><p>{plan?.summary || "Plan load ho raha hai..."}</p>
            {(plan?.priorities || []).map((item) => <article key={item.listingId} className="ai-agent-lot"><h3>{item.title}</h3><p>Risk: {item.risk.level} · Fast price: PKR {item.price.fastSalePricePKR}</p><span>{item.advice}</span></article>)}
          </div>
          <div className="ai-agent-card"><h2>AI Agent Suite</h2><p>B-Stock style market power se aage: investigator, expiry rescue, buyer hunter, price war, trust, logistics aur inventory auditor agents.</p><div className="ai-agent-grid">{(suite?.agents || []).map((agent) => <article key={agent.id} className="ai-agent-lot"><h3>{agent.name}</h3><p>{agent.power}</p><button onClick={() => runAgent(agent.id)} disabled={loading}>Agent chalain</button></article>)}</div>{agentResult ? <div className="ai-agent-lot"><h3>{agentResult.agent?.name}</h3><p>{agentResult.summary}</p><span>{agentResult.headline}</span></div> : null}</div>
          <div className="ai-agent-grid">
            <div className="ai-agent-card"><h2>AI se poochein</h2><textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Misal: near-expiry lot jaldi kaise bechoon?" /><button onClick={ask} disabled={loading}>AI jawab dein</button>{answer && <p>{answer}</p>}</div>
            <div className="ai-agent-card"><h2>Negotiation Draft</h2><button onClick={makeDraft} disabled={loading}>Draft banayein</button>{draft && <p>{draft}</p>}</div>
          </div>
        </>
      )}
      <small>AI sirf mashwara deta hai. Final deal approval aap khud dete hain. Buyer inspection ke baad cash spot par hoga; wallet sirf 1% seller + 1% buyer commission ke liye hai.</small>
    </section>
  );
}
