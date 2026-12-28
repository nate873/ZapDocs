import Footer from "./Footer.jsx";
import App from "./App.jsx";
import { useHomeSeo, seoRoute } from "./LoanSeoPages";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import ZapDocsLegal, { legalRoute } from "./ZapDocsLegal";
import Pricing from "./Pricing";
import Demo from "./Demo";
import Header, { ZapDocsLogo } from "./Header.jsx";

const configuredUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const configuredKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "").trim();
let supabase = null;
let supabaseSetupError = "";
try {
  const url = new URL(configuredUrl);
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("Supabase URL must begin with https:// or http://.");
  }
  if (!configuredKey) throw new Error("Missing VITE_SUPABASE_PUBLISHABLE_KEY.");
  supabase = createClient(url.origin, configuredKey);
} catch (error) {
  supabaseSetupError = `Supabase configuration problem: ${error.message}. Check webapp/frontend/.env and restart Vite.`;
}

async function authFetch(path, options = {}) {
  if (!supabase) throw new Error(supabaseSetupError);
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.access_token) throw new Error("Please sign in to ZapDocs again.");
  return fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
      Authorization: `Bearer ${session.access_token}`,
    },
  });
}

async function apiJson(path, options = {}) {
  const response = await authFetch(path, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || data?.details || `Request failed (${response.status})`);
  return data;
}


import teamPhoto from "./assets/happy-busy-executive-people-working-260nw-2510293371.webp";
import loanScreen from "./assets/loanscreen.png";
import loanScreen2 from "./assets/loanscreen2.png";
import notePreview from "./assets/3333.png";
import mortgagePreview from "./assets/screenshot2.png";
import deedPreview from "./assets/screenshot3.png";

const FIELD_GROUPS = [
  {
    name: "Loan Info",
    fields: [
      ["LOAN_NUMBER", "Loan Number"],
      ["LOAN_AMOUNT", "Loan Amount ($)"],
      ["INTEREST_RATE", "Interest Rate (%)"],
      ["MONTHLY_PAYMENT", "Monthly Payment ($)"],
      ["NUMBER_OF_PAYMENTS", "Number of Payments (Note table)"],
      ["LOAN_TERM", "Loan Term (e.g. 36 months)"],
      ["BALLOON_PAYMENT", "Balloon Payment ($)"],
      ["COMMISSION", "Commission ($)"],
      ["DEFAULT_RATE", "Default Rate (%)"],
      ["LOAN_POSITION", "Loan Position (e.g. 1st)"],
    ],
  },
  {
    name: "Dates",
    fields: [
      ["NOTE_DATE", "Note Date (e.g. August 11, 2026)"],
      ["CLOSING_DATE", "Closing Date"],
      ["FIRST_PAYMENT", "First Payment Date"],
      ["MATURITY_DATE", "Maturity Date"],
      ["SERVICING_DATE", "Servicing Agreement Date (e.g. August 11, 2026)"],
    ],
  },
  {
    name: "Prepayment (FL Note, Sec. 5)",
    fields: [
      ["PREPAID_PAYMENTS", "Prepaid Payments Total ($)"],
      ["FIRST_PREPAID_MONTH", "First Prepaid Month (e.g. September 2026)"],
      ["LAST_PREPAID_MONTH", "Last Prepaid Month (e.g. February 2027)"],
      ["FIRST_PAYMENT_DUE", "First Payment Due to Servicer (date)"],
    ],
  },
  {
    name: "Property",
    fields: [
      ["PROPERTY_ADDRESS", "Property Address (full)"],
      ["PROPERTY_CITY", "Property City"],
      ["PROPERTY_STATE", "Property State"],
      ["PROPERTY_ZIP", "Property Zip"],
      ["COUNTY", "County"],
      ["APN", "APN (Parcel Number)"],
      ["TITLE_NUMBER", "Title Number"],
      ["TRUSTEE", "Trustee (CA only)"],
      ["CITY", "Execution City (CA Note header)"],
      ["INTEREST_COMMENCE", "Interest Commencement Date"],
      ["PROPERTY_TYPE", "Property Type"],
    ],
  },
  {
    name: "Borrower",
    fields: [
      ["VESTING", "Vesting / Borrower Entity Name"],
      ["MAILING_ADDRESS", "Borrower Mailing Address"],
      ["BORROWER_1", "Borrower 1 Name"],
      ["BORROWER_2", "Borrower 2 Name (optional)"],
      ["TAX_ID", "Borrower Tax ID / SSN"],
      ["SIGNATURE_FOOTER", "Signer 1 Name"],
      ["SIGNATURE_TITLE", "Signer 1 Title"],
      ["SIGNATURE_FOOTER_2", "Signer 2 Name (optional)"],
      ["SIGNATURE_TITLE_2", "Signer 2 Title (optional)"],
    ],
  },
  {
    name: "Lender",
    fields: [
      ["LENDER", "Lender (as it appears in body text)"],
      ["LENDER_NAME", "Lender Name (short form)"],
      ["LENDER_ADDRESS", "Lender Address"],
      ["LENDER_OWNERSHIP", "Lender Ownership % (e.g. 57.16%)"],
    ],
  },
  {
    name: "Disclosure (CA only)",
    fields: [
      ["LTV", "Loan-to-Value % (e.g. 65%)"],
      ["MARKET_VALUE", "Estimated Market Value ($)"],
      ["CURRENT_ENCUMBRANCE", "Current Encumbrance ($)"],
      ["FUTURE_ENCUMBRANCE", "Encumbrance After This Loan ($)"],
      ["FUTURE_EQUITY", "Borrower's Equity After This Loan ($)"],
      ["GROSS_INCOME", "Borrower Gross Income ($)"],
      ["GROSS_SALARY", "Borrower Gross Salary ($)"],
      ["MONTHLY_EXPENSES", "Borrower Monthly Expenses ($)"],
      ["ESCROW_NAME", "Escrow Holder Name"],
      ["ESCROW_ADDRESS", "Escrow Holder Address"],
    ],
  },
];

const ALL_FIELDS = FIELD_GROUPS.flatMap((g) => g.fields.map((f) => f[0]));

// One entry per row of the PAYMENTS table in the Note (Section 3).
const PAYMENT_ROW_FIELDS = ["COUNT", "START", "DESCRIPTION", "RATE", "AMOUNT"];

function emptyPaymentRow() {
  const row = {};
  PAYMENT_ROW_FIELDS.forEach((name) => (row[name] = ""));
  return row;
}

function emptyFields() {
  const obj = {};
  ALL_FIELDS.forEach((name) => (obj[name] = ""));
  obj.STATE = "FL";
  obj.PAYMENT_ROWS = [emptyPaymentRow()];
  return obj;
}

function LoanWorkspace() {
  const [loans, setLoans] = useState([]); // [{id, label}]
  const [activeId, setActiveId] = useState(null);
  const [fields, setFields] = useState(emptyFields());
  const [labelInput, setLabelInput] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error
  const [genStatus, setGenStatus] = useState("idle"); // idle | generating | error
  const [lenderInstStatus, setLenderInstStatus] = useState("idle"); // idle | generating | error
  const [disclosureStatus, setDisclosureStatus] = useState("idle"); // idle | generating | error
  const [errorMsg, setErrorMsg] = useState("");
  const [lenderInstErrorMsg, setLenderInstErrorMsg] = useState("");
  const [disclosureErrorMsg, setDisclosureErrorMsg] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [workspaceError, setWorkspaceError] = useState("");

  const paymentRows = fields.PAYMENT_ROWS || [];

  const refreshList = useCallback(async () => {
    const data = await apiJson("/api/loans");
    if (!Array.isArray(data)) throw new Error("The server did not return a loan list. Check your Vite API proxy.");
    setLoans(data);
    return data;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await refreshList();
        if (data.length > 0) await openLoan(data[0].id);
      } catch (err) {
        setWorkspaceError(err.message || "Unable to load loans.");
      } finally {
        setLoadingList(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openLoan(id) {
    setActiveId(id);
    let data;
    try {
      data = await apiJson(`/api/loans/${id}`);
      setWorkspaceError("");
    } catch (err) {
      setWorkspaceError(err.message || "Unable to open loan.");
      return;
    }
    const incoming = { ...emptyFields(), ...data.fields };
    // A loan saved before the payments table existed comes back with an empty
    // list — show one blank row so there's something to type into.
    if (!Array.isArray(incoming.PAYMENT_ROWS) || incoming.PAYMENT_ROWS.length === 0) {
      incoming.PAYMENT_ROWS = [emptyPaymentRow()];
    }
    setFields(incoming);
    setLabelInput(data.label || "");
    setSaveStatus("idle");
  }

  async function handleAddLoan() {
    try {
      const data = await apiJson("/api/loans", { method: "POST" });
      await refreshList();
      setActiveId(data.id);
      setFields(emptyFields());
      setLabelInput(data.label || "New Loan");
      setSaveStatus("idle");
      setWorkspaceError("");
    } catch (err) {
      setWorkspaceError(err.message || "Unable to create loan.");
    }
  }

  async function handleDeleteLoan(id, e) {
    e.stopPropagation();
    if (!window.confirm("Delete this loan? This can't be undone.")) return;
    try {
      await apiJson(`/api/loans/${id}`, { method: "DELETE" });
      const data = await refreshList();
      if (activeId === id) {
        if (data.length > 0) {
          await openLoan(data[0].id);
        } else {
          setActiveId(null);
          setFields(emptyFields());
          setLabelInput("");
        }
      }
      setWorkspaceError("");
    } catch (err) {
      setWorkspaceError(err.message || "Unable to delete loan.");
    }
  }

  function handleChange(name, value) {
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  // ---- Payment schedule rows ----

  function handleRowChange(index, key, value) {
    setFields((prev) => {
      const rows = [...(prev.PAYMENT_ROWS || [])];
      rows[index] = { ...rows[index], [key]: value };
      return { ...prev, PAYMENT_ROWS: rows };
    });
  }

  function handleAddRow() {
    setFields((prev) => ({
      ...prev,
      PAYMENT_ROWS: [...(prev.PAYMENT_ROWS || []), emptyPaymentRow()],
    }));
  }

  function handleRemoveRow(index) {
    setFields((prev) => {
      const rows = (prev.PAYMENT_ROWS || []).filter((_, i) => i !== index);
      return { ...prev, PAYMENT_ROWS: rows.length ? rows : [emptyPaymentRow()] };
    });
  }

  function handleMoveRow(index, direction) {
    setFields((prev) => {
      const rows = [...(prev.PAYMENT_ROWS || [])];
      const target = index + direction;
      if (target < 0 || target >= rows.length) return prev;
      [rows[index], rows[target]] = [rows[target], rows[index]];
      return { ...prev, PAYMENT_ROWS: rows };
    });
  }

  // ---- Save / generate ----

  async function handleSave() {
    if (!activeId) return;
    setSaveStatus("saving");
    try {
      const data = await apiJson(`/api/loans/${activeId}`, {
        method: "PUT",
        body: JSON.stringify({ fields, label: labelInput }),
      });
      setLabelInput(data.label);
      await refreshList();
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 1500);
    } catch (err) {
      setSaveStatus("error");
      setWorkspaceError(err.message || "Save failed.");
    }
  }

  async function saveActiveLoan() {
    // Shared helper: persist current fields before either generate action,
    // so the downloaded doc(s) always match what's on screen.
    await apiJson(`/api/loans/${activeId}`, {
      method: "PUT",
      body: JSON.stringify({ fields, label: labelInput }),
    });
    await refreshList();
  }

  async function handleGenerate() {
    if (!activeId) return;
    setGenStatus("generating");
    setErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(`/api/loans/${activeId}/generate`, {
        method: "POST",
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Server responded ${res.status}`);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Loan_${loanNumber}_Documents.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setGenStatus("idle");
    } catch (err) {
      setGenStatus("error");
      setErrorMsg(err.message || "Something went wrong generating the documents.");
    }
  }

  async function handleGenerateLenderInstructions() {
    if (!activeId) return;
    setLenderInstStatus("generating");
    setLenderInstErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(
        `/api/loans/${activeId}/generate-lender-instructions`,
        { method: "POST" }
      );
      if (!res.ok) {
        let message = `Server responded ${res.status}`;
        try {
          const data = await res.json();
          message = data.error || message;
        } catch {
          const text = await res.text();
          if (text) message = text;
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Lender_Instructions_Loan_${loanNumber}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setLenderInstStatus("idle");
    } catch (err) {
      setLenderInstStatus("error");
      setLenderInstErrorMsg(
        err.message || "Something went wrong generating lender instructions."
      );
    }
  }

  async function handleGenerateDisclosure() {
    if (!activeId) return;
    setDisclosureStatus("generating");
    setDisclosureErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(
        `/api/loans/${activeId}/generate-disclosure`,
        { method: "POST" }
      );
      if (!res.ok) {
        let message = `Server responded ${res.status}`;
        try {
          const data = await res.json();
          message = data.error || message;
        } catch {
          const text = await res.text();
          if (text) message = text;
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Lender_Disclosure_Loan_${loanNumber}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setDisclosureStatus("idle");
    } catch (err) {
      setDisclosureStatus("error");
      setDisclosureErrorMsg(
        err.message || "Something went wrong generating the disclosure document."
      );
    }
  }

  return (
    <div className="app-shell">
      <style>{`
        .lender-inst-btn {
          padding: 10px 20px;
          border-radius: 999px;
          border: 1.5px solid #d6dbe4;
          background: #ffffff;
          color: #3452eb;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .lender-inst-btn:hover:not(:disabled) {
          background: #eef1ff;
          border-color: #3452eb;
        }
        .lender-inst-btn:active:not(:disabled) {
          background: #e2e7ff;
        }
        .lender-inst-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* ---- Payment schedule table editor ---- */
        .pay-note {
          margin: 0 0 14px;
          font-size: 13px;
          line-height: 1.5;
          color: #5b6472;
        }
        .pay-grid {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pay-row {
          display: grid;
          grid-template-columns: 0.7fr 0.9fr 1.6fr 0.7fr 0.9fr 62px;
          gap: 8px;
          align-items: center;
        }
        .pay-head {
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          color: #5b6472;
        }
        .pay-head span {
          padding-left: 2px;
        }
        .pay-row input {
          width: 100%;
          padding: 8px 10px;
          border: 1px solid #d6dbe4;
          border-radius: 8px;
          font-size: 14px;
          font-family: inherit;
          box-sizing: border-box;
        }
        .pay-row input:focus {
          outline: none;
          border-color: #3452eb;
          box-shadow: 0 0 0 3px rgba(52, 82, 235, 0.12);
        }
        .pay-row-tools {
          display: flex;
          gap: 4px;
          justify-content: flex-end;
        }
        .pay-icon-btn {
          width: 26px;
          height: 28px;
          padding: 0;
          border: 1px solid #d6dbe4;
          border-radius: 6px;
          background: #fff;
          color: #5b6472;
          font-size: 13px;
          line-height: 1;
          cursor: pointer;
        }
        .pay-icon-btn:hover:not(:disabled) {
          border-color: #3452eb;
          color: #3452eb;
          background: #eef1ff;
        }
        .pay-icon-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .pay-icon-btn.danger:hover {
          border-color: #d33;
          color: #d33;
          background: #fdeeee;
        }
        .add-row-btn {
          margin-top: 12px;
          padding: 8px 16px;
          border-radius: 999px;
          border: 1.5px dashed #b9c0cc;
          background: #fff;
          color: #3452eb;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
        }
        .add-row-btn:hover {
          border-style: solid;
          border-color: #3452eb;
          background: #eef1ff;
        }
        @media (max-width: 900px) {
          .pay-row {
            grid-template-columns: 1fr 1fr;
          }
          .pay-head {
            display: none;
          }
          .pay-row-tools {
            grid-column: 1 / -1;
          }
        }
      `}</style>
      <aside className="sidebar">
        <div className="sidebar-header">
          <p className="eyebrow">Action Funding</p>
          <h2>Loans</h2>
        </div>
        <button className="add-loan-btn" onClick={handleAddLoan}>
          + New Loan
        </button>
        <nav className="loan-tabs">
          {loadingList && <p className="sidebar-empty">Loading…</p>}
          {!loadingList && loans.length === 0 && (
            <p className="sidebar-empty">No loans yet. Add one above.</p>
          )}
          {loans.map((loan) => (
            <button
              key={loan.id}
              className={`loan-tab${loan.id === activeId ? " active" : ""}`}
              onClick={() => openLoan(loan.id)}
            >
              <span className="loan-tab-label">{loan.label}</span>
              <span
                className="loan-tab-delete"
                onClick={(e) => handleDeleteLoan(loan.id, e)}
                title="Delete loan"
              >
                ×
              </span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-panel">
        {workspaceError && <p className="error-msg" role="alert" style={{ padding: "16px 24px" }}>{workspaceError}</p>}
        {!activeId && !loadingList && (
          <div className="empty-state">
            <p>Select a loan on the left, or add a new one to get started.</p>
          </div>
        )}

        {activeId && (
          <>
            <header className="page-header">
              <label className="tab-name-label" htmlFor="tab-name">
                Tab name
              </label>
              <input
                id="tab-name"
                className="tab-name-input"
                type="text"
                value={labelInput}
                onChange={(e) => {
                  const value = e.target.value;
                  setLabelInput(value);
                  // Reflect the typed name in the sidebar immediately, so it's
                  // obvious it's "taking" even before you hit Save.
                  setLoans((prev) =>
                    prev.map((loan) =>
                      loan.id === activeId
                        ? { ...loan, label: value || "New Loan" }
                        : loan
                    )
                  );
                }}
                placeholder="e.g. Ramirez / 92nd"
              />
              <p className="subtitle">
                This loan's info is saved automatically when you click Save,
                and stays here for you to come back and update anytime.
              </p>
            </header>

            <div className="state-toggle-row">
              <span className="state-toggle-label">Loan State</span>
              <div className="state-toggle">
                <button
                  type="button"
                  className={`state-option${fields.STATE === "FL" ? " active" : ""}`}
                  onClick={() => handleChange("STATE", "FL")}
                >
                  Florida
                </button>
                <button
                  type="button"
                  className={`state-option${fields.STATE === "CA" ? " active" : ""}`}
                  onClick={() => handleChange("STATE", "CA")}
                >
                  California
                </button>
              </div>
              <span className="state-toggle-note">
                {fields.STATE === "CA"
                  ? "Generates a Deed of Trust instead of a Mortgage."
                  : "Generates a Mortgage instead of a Deed of Trust."}
              </span>
            </div>

            <div className="form-body">
              {FIELD_GROUPS.map((group) => (
                <fieldset key={group.name}>
                  <legend>{group.name}</legend>
                  <div className="row-list">
                    {group.fields
                      .filter(([name]) => {
                        // Only show the second signer fields after a second borrower
                        // has actually been entered.
                        if (
                          name === "SIGNATURE_FOOTER_2" ||
                          name === "SIGNATURE_TITLE_2"
                        ) {
                          return Boolean((fields.BORROWER_2 || "").trim());
                        }
                        return true;
                      })
                      .map(([name, label]) => (
                        <div key={name} className="row">
                          <label htmlFor={name}>{label}</label>
                          <input
                            type="text"
                            id={name}
                            name={name}
                            autoComplete="off"
                            value={fields[name]}
                            onChange={(e) => handleChange(name, e.target.value)}
                          />
                        </div>
                      ))}
                  </div>
                </fieldset>
              ))}

              <fieldset>
                <legend>Payment Schedule (Note, Sec. 3)</legend>
                <p className="pay-note">
                  Each line below becomes one row of the PAYMENTS table in the
                  Note. Add as many rate tiers as the loan needs. Leave
                  Description blank to get "Monthly Beginning 09/01/2026"
                  automatically from the start date, or type your own wording to
                  override it. Don't type the $ or % — those are added for you.
                </p>

                <div className="pay-grid">
                  <div className="pay-row pay-head">
                    <span># of Payments</span>
                    <span>Starting</span>
                    <span>Description (optional)</span>
                    <span>Rate</span>
                    <span>Payment</span>
                    <span />
                  </div>

                  {paymentRows.map((row, index) => (
                    <div className="pay-row" key={index}>
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} number of payments`}
                        placeholder="6"
                        value={row.COUNT || ""}
                        onChange={(e) =>
                          handleRowChange(index, "COUNT", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} start date`}
                        placeholder="09/01/2026"
                        value={row.START || ""}
                        onChange={(e) =>
                          handleRowChange(index, "START", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} description`}
                        placeholder="Monthly Beginning 09/01/2026"
                        value={row.DESCRIPTION || ""}
                        onChange={(e) =>
                          handleRowChange(index, "DESCRIPTION", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} interest rate`}
                        placeholder="6"
                        value={row.RATE || ""}
                        onChange={(e) =>
                          handleRowChange(index, "RATE", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} payment amount`}
                        placeholder="1,200.00"
                        value={row.AMOUNT || ""}
                        onChange={(e) =>
                          handleRowChange(index, "AMOUNT", e.target.value)
                        }
                      />
                      <div className="pay-row-tools">
                        <button
                          type="button"
                          className="pay-icon-btn"
                          title="Move row up"
                          disabled={index === 0}
                          onClick={() => handleMoveRow(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="pay-icon-btn"
                          title="Move row down"
                          disabled={index === paymentRows.length - 1}
                          onClick={() => handleMoveRow(index, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="pay-icon-btn danger"
                          title="Remove row"
                          onClick={() => handleRemoveRow(index)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="add-row-btn"
                  onClick={handleAddRow}
                >
                  + Add payment row
                </button>
              </fieldset>
            </div>

            <div className="action-bar">
              <button
                className="save-btn"
                onClick={handleSave}
                disabled={saveStatus === "saving"}
              >
                {saveStatus === "saving"
                  ? "Saving…"
                  : saveStatus === "saved"
                  ? "Saved ✓"
                  : "Save"}
              </button>
              <button
                className="generate-btn"
                onClick={handleGenerate}
                disabled={genStatus === "generating"}
              >
                {genStatus === "generating" ? "Generating…" : "Generate documents"}
              </button>
              <button
                className="lender-inst-btn"
                onClick={handleGenerateLenderInstructions}
                disabled={lenderInstStatus === "generating"}
              >
                {lenderInstStatus === "generating"
                  ? "Generating…"
                  : "Generate lender documents"}
              </button>
              <button
                className="lender-inst-btn"
                onClick={handleGenerateDisclosure}
                disabled={disclosureStatus === "generating"}
              >
                {disclosureStatus === "generating"
                  ? "Generating…"
                  : "Generate disclosure"}
              </button>
              <span className="submit-note">
                "Generate documents" downloads the full .zip package.
                "Generate lender documents" downloads just the servicing
                agreement as a single Word file. "Generate disclosure"
                downloads the lender disclosure statement (CA loans only).
              </span>
            </div>

            {genStatus === "error" && (
              <p className="error-msg" role="alert">
                {errorMsg}
              </p>
            )}
            {lenderInstStatus === "error" && (
              <p className="error-msg" role="alert">
                {lenderInstErrorMsg}
              </p>
            )}
            {disclosureStatus === "error" && (
              <p className="error-msg" role="alert">
                {disclosureErrorMsg}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function ZapImpactStats() {
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [node, setNode] = useState(null);
  useEffect(() => {
    if (!node || started) return;
    if (!('IntersectionObserver' in window)) { setStarted(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setStarted(true); observer.disconnect(); }
    }, { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, started]);
  useEffect(() => {
    if (!started) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setProgress(1); return; }
    let frame;
    const start = performance.now();
    const tick = now => {
      const t = Math.min(1, (now-start)/1600);
      setProgress(1-Math.pow(1-t,3));
      if(t<1) frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started]);
  const stats = [[12000,'$','','Estimated annual labor savings','#2867ff'],[240,'','','Estimated annual hours saved','#08b8c5'],[50,'','+','Document templates available*','#bd47f2'],[60,'','+','Loan data fields supported','#ff735f']];
  return <section ref={setNode} className="zi-stats" aria-label="ZapDocs platform statistics">
    <style>{`
      .zi-stats{max-width:1220px;margin:auto;padding:44px 28px 52px;font-family:inherit;box-sizing:border-box}
      .zi-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0}
      .zi-stat{padding:5px 25px;border-left:1px solid #e0e5ef;min-width:0}
      .zi-stat:first-child{border-left:0;padding-left:0}
      .zi-stat strong{display:block;font-size:clamp(34px,4.6vw,64px);line-height:1.05;letter-spacing:-.055em;font-weight:800;font-variant-numeric:tabular-nums}
      .zi-stat span{display:block;font-size:17px;line-height:1.4;font-weight:700;color:#10143b;margin-top:8px}
      .zi-stats p{font-size:12px;line-height:1.6;color:#64748b;margin:18px 0 0}
      @media(max-width:760px){.zi-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:24px}.zi-stat:nth-child(odd){border-left:0;padding-left:0}.zi-stat{padding-right:8px}.zi-stat span{font-size:14px}}
    `}</style>
    <div className="zi-stat-grid">{stats.map(([n,prefix,suffix,label,color])=><div className="zi-stat" key={label}><strong style={{color}} aria-label={`${prefix}${n.toLocaleString('en-US')}${suffix}`}><span aria-hidden="true" style={{display:'inline',font:'inherit',color:'inherit',margin:0}}>{prefix}{Math.round(n*progress).toLocaleString('en-US')}{suffix}</span></strong><span>{label}</span></div>)}</div>
    <p>Illustrative estimate: 10 loans/month × 2 hours saved per loan × $50/hour. Gross labor savings before software costs; actual results vary. *Template count subject to confirmation.</p>
  </section>;
}

function ZapAnimatedOverview() {
  const cards = [['Saved loans','12','#e9eeff','#315cff'],['Recorded loan volume','$2.6M','#d9f7e9','#078359'],['Average interest rate','11.86%','#f0e6ff','#8439d7'],['Maturing in 90 days','4','#fff0d9','#ad610c']];
  return <div className="zi-visual" aria-label="Illustrative ZapDocs loan dashboard">
    <style>{`
      .zi-visual{position:relative;padding:26px 18px;background:linear-gradient(145deg,#e8efff,#e0f8ed 75%);border-radius:28px;min-width:0;box-sizing:border-box;overflow:hidden}
      .zi-panel{background:white;border:1px solid #e3e9f2;border-radius:18px;padding:18px;box-shadow:0 18px 38px #14264c20;animation:zi-float 6s ease-in-out infinite;min-width:0}
      .zi-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:15px;color:#10143b}.zi-head strong{font-size:20px;letter-spacing:-.04em}.zi-head small{font-size:10px;color:#64748b;background:#f1f5f9;padding:5px 8px;border-radius:20px}
      .zi-mini-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.zi-mini{padding:13px;border-radius:12px;min-width:0}.zi-mini span{display:block;font-size:10px;font-weight:700;line-height:1.4}.zi-mini strong{display:block;font-size:clamp(19px,2vw,28px);letter-spacing:-.04em;color:#15243c;margin-top:12px}
      .zi-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.zi-chart{border:1px solid #e4e9f2;border-radius:12px;padding:12px;min-width:0;color:#10143b}.zi-chart b{display:block;font-size:12px;margin-bottom:12px}.zi-chart small{font-size:10px;color:#64748b;display:block;text-align:center;margin-top:9px}
      .zi-ring{width:100px;height:100px;max-width:100%;margin:0 auto;position:relative;display:grid;place-items:center}.zi-ring svg{width:100%;height:100%;transform:rotate(-90deg)}.zi-ring circle.zi-arc{animation:zi-ring-reveal 5s ease-in-out infinite}.zi-ring strong{position:absolute;font-size:22px;color:#10143b}
      .zi-bars{height:100px;display:flex;align-items:flex-end;gap:7px;border-bottom:1px solid #dce3ee;padding:0 2px}.zi-bars i{flex:1;border-radius:5px 5px 0 0;transform-origin:bottom;animation:zi-bar-rise 3s ease-in-out infinite}
      @keyframes zi-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes zi-bar-rise{0%,100%{transform:scaleY(.88)}50%{transform:scaleY(1)}}
      @keyframes zi-ring-reveal{0%,100%{opacity:.8}50%{opacity:1}}
      @media(prefers-reduced-motion:reduce){.zi-panel,.zi-bars i,.zi-ring circle.zi-arc{animation:none}}
      @media(max-width:420px){.zi-visual{padding:15px 9px}.zi-panel{padding:10px}.zi-chart{padding:8px}.zi-mini{padding:9px}}
    `}</style>
    <div className="zi-panel"><div className="zi-head"><strong>Loan overview</strong><small>Sample data</small></div>
      <div className="zi-mini-grid">{cards.map(([label,value,bg,color])=><div className="zi-mini" style={{background:bg,color}} key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className="zi-charts"><div className="zi-chart"><b>Loans by state</b><div className="zi-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="39" fill="none" stroke="#e1e8f0" strokeWidth="17"/><circle className="zi-arc" cx="50" cy="50" r="39" fill="none" stroke="#315cff" strokeWidth="17" strokeDasharray="143 245"/><circle className="zi-arc" cx="50" cy="50" r="39" fill="none" stroke="#a33ef0" strokeWidth="17" strokeDasharray="102 245" strokeDashoffset="-143"/></svg><strong>12</strong></div><small>7 Florida · 5 California</small></div>
      <div className="zi-chart"><b>Document activity</b><div className="zi-bars" aria-hidden="true">{[38,60,49,78,94].map((height,i)=><i key={i} style={{height:`${height}%`,background:['#315cff','#ff735f','#bd47f2','#08b8c5','#315cff'][i],animationDelay:`${i*.18}s`}}/>)}</div><small>Illustrative weekly activity</small></div></div>
    </div>
  </div>;
}

const ZAP_COMPARISON_PRICES = {
  setup: 149.99,
  maintenance: 199.99,
  payAsYouGo: 99,
  professional: { monthly: 399, limit: 10 },
  business: { monthly: 799, limit: 25 },
  lightningSetup: 495,
  lightningMaintenance: 495,
};
const zapComparisonMoney = amount => amount.toLocaleString("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2,
});

function zapComparisonEstimate(count) {
  const prices = ZAP_COMPARISON_PRICES;
  if (!Number.isSafeInteger(count) || count < 1 || count > prices.business.limit) return null;
  // Only compare published/proposed package limits. Do not assume repeat Pay As You Go
  // purchases, overage rates, or enterprise pricing.
  const best = count === 1
    ? { name: "Pay As You Go", monthly: prices.payAsYouGo }
    : count <= prices.professional.limit
      ? { name: "Professional", monthly: prices.professional.monthly }
      : { name: "Business", monthly: prices.business.monthly };
  const lightningRate = count <= 10 ? 500 : 350;
  const lightningMonthly = count * lightningRate;
  const zapFirstYear = best.monthly * 12 + prices.setup + prices.maintenance;
  const lightningFirstYear = lightningMonthly * 12 + prices.lightningSetup + prices.lightningMaintenance;
  return {
    ...best, lightningRate, lightningMonthly, zapFirstYear, lightningFirstYear,
    zapPerFile: best.monthly / count,
    zapFirstYearPerFile: zapFirstYear / (count * 12),
    lightningFirstYearPerFile: lightningFirstYear / (count * 12),
    monthlySavings: lightningMonthly - best.monthly,
    firstYearSavings: lightningFirstYear - zapFirstYear,
  };
}

function ZapPricingComparison({ onPricing, onDemo }) {
  const prices = ZAP_COMPARISON_PRICES;
  const money = zapComparisonMoney;
  const [volume, setVolume] = useState("10");
  const estimate = zapComparisonEstimate(Number(volume));
  const professionalRate = money(prices.professional.monthly / prices.professional.limit);
  const businessRate = money(prices.business.monthly / prices.business.limit);
  const compact = amount => amount.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const payGoRate = compact(prices.payAsYouGo);
  const rows = [
    ["Setup fee", money(prices.setup), compact(prices.lightningSetup)],
    ["Annual maintenance", money(prices.maintenance), compact(prices.lightningMaintenance)],
    ["1 file/mo (per file)", payGoRate, "$500"],
    [prices.professional.limit + " files/mo (per file)", professionalRate, "$500"],
    [prices.business.limit + " files/mo (per file)", businessRate, "$350"],
  ];
  return (
    <section className="zap-section zap-compare" id="pricing-comparison" aria-labelledby="zap-compare-title">
      <style>{`
        .zap-compare{background:#f1f5ff}
        .zap-compare .zc-intro{max-width:760px;margin:0 auto 24px;text-align:center}
        .zap-compare .zc-intro h2{margin:0}
        .zc-table-wrap{overflow-x:auto;background:#fff;border:1px solid #dbe3f1;border-radius:20px;box-shadow:0 12px 34px #102f4910}
        .zc-table-wrap:focus-visible{outline:2px solid var(--zap-blue);outline-offset:4px}
        .zc-table{width:100%;min-width:520px;border-collapse:collapse;text-align:left;font-size:15px;line-height:1.5}
        .zc-table th,.zc-table td{padding:13px 22px;border-bottom:1px solid #e2e8f0;vertical-align:middle}
        .zc-table thead th{font-size:17px;background:#f8fafc;color:var(--zap-ink);font-weight:800}
        .zc-table thead th:nth-child(2){background:var(--zap-blue);color:white}
        .zc-table tbody th{font-weight:650;color:var(--zap-ink);width:38%}
        .zc-table tbody td:nth-child(2){background:#edf2ff;color:#243fc4;font-weight:750;width:31%}
        .zc-table tbody td:last-child{color:#48566a;width:31%}
        .zc-table tbody tr:last-child>*{border-bottom:0}
        .zc-calculator{margin-top:28px;background:white;border:1px solid #dbe3f1;border-radius:20px;padding:24px;box-shadow:0 12px 34px #102f4910}
        .zc-calculator h3{font-size:21px;color:var(--zap-ink);margin:0 0 8px}
        .zc-calculator p{color:var(--zap-muted);line-height:1.55;font-size:14px;margin:0}
        .zc-input-row{display:flex;align-items:flex-end;gap:18px;flex-wrap:wrap;margin:20px 0 18px}
        .zc-input-row label{display:flex;flex-direction:column;gap:7px;font-size:13px;font-weight:700;color:var(--zap-ink)}
        .zc-input-row input{width:160px;max-width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:11px 12px;background:#fff;color:#111827;font:inherit;font-size:16px}
        .zc-input-row input:focus{outline:2px solid var(--zap-blue);outline-offset:2px}
        .zc-model{color:var(--zap-blue);font-weight:750;font-size:14px;padding:0 0 11px}
        .zc-examples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0 0 18px}
        .zc-example{background:#f8faff;border:1px solid #dbe3f1;border-radius:15px;padding:18px;min-width:0}
        .zc-example h4{font-size:14px;margin:0 0 10px;color:var(--zap-ink)}
        .zc-example strong{display:block;font-size:clamp(22px,2.5vw,34px);letter-spacing:-.045em;color:var(--zap-blue);overflow-wrap:anywhere}
        .zc-example span{display:block;color:var(--zap-muted);font-size:13px;line-height:1.5;margin-top:6px}
        .zc-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}
        .zc-breakdown p{background:#f8fafc;border-radius:10px;padding:12px 14px}
        .zc-notes{font-size:12px;color:#536478;line-height:1.7;margin:18px 0}
        .zc-notes p{margin:4px 0}
        .zc-notes summary{width:fit-content;cursor:pointer;font-weight:650;margin:8px 0}
        .zc-notes summary:focus-visible{outline:2px solid var(--zap-blue);outline-offset:3px}
        .zc-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:26px}
        @media(max-width:760px){.zc-examples{grid-template-columns:1fr}.zc-breakdown{grid-template-columns:1fr}.zc-calculator{padding:18px}.zc-table th,.zc-table td{padding:12px 14px}}
      `}</style>
      <div className="zap-section-inner">
        <div className="zc-intro">
          <h2 id="zap-compare-title">ZapDocs vs. Lightning Docs</h2>
        </div>
        <div className="zc-table-wrap" tabIndex={0} role="region" aria-label="Scrollable loan document pricing comparison">
          <table className="zc-table">
            <thead><tr><th scope="col">Pricing</th><th scope="col">ZapDocs</th><th scope="col">Lightning Docs</th></tr></thead>
            <tbody>{rows.map(([label, zap, lightning]) => (
              <tr key={label}><th scope="row">{label}</th><td>{zap}</td><td>{lightning}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="zc-calculator">
          <h3>Cost calculator</h3>
          <div className="zc-input-row">
            <label htmlFor="zc-monthly-volume">Files/month
              <input id="zc-monthly-volume" type="number" inputMode="numeric" min="1" max={prices.business.limit} step="1" value={volume} onChange={event => setVolume(event.target.value)} aria-invalid={!estimate} />
            </label>
            {estimate && <div className="zc-model">{estimate.name}</div>}
          </div>
          {estimate ? (
            <div aria-live="polite">
              <div className="zc-examples">
                <div className="zc-example">
                  <h4>ZapDocs / file</h4>
                  <strong>{money(estimate.zapPerFile)}</strong>
                  <span>{compact(estimate.monthly)}/mo</span>
                  <span>{money(estimate.zapFirstYearPerFile)}/file · year 1</span>
                </div>
                <div className="zc-example">
                  <h4>Lightning Docs / file</h4>
                  <strong>{money(estimate.lightningRate)}</strong>
                  <span>{compact(estimate.lightningMonthly)}/mo</span>
                  <span>{money(estimate.lightningFirstYearPerFile)}/file · year 1</span>
                </div>
                <div className="zc-example">
                  <h4>Year 1 savings (est.)</h4>
                  <strong>{money(estimate.firstYearSavings)}</strong>
                  <span>{compact(estimate.monthlySavings)}/mo saved</span>
                </div>
              </div>
              <div className="zc-breakdown">
                <p><strong>ZapDocs · year 1:</strong> {money(estimate.zapFirstYear)}</p>
                <p><strong>Lightning Docs · year 1:</strong> {money(estimate.lightningFirstYear)}</p>
              </div>
            </div>
          ) : <p role="status">Enter 1–25 files/month.</p>}
        </div>
        <div className="zc-notes">
          <p>Proposed ZapDocs pricing. Subscription rates shown at full usage. Annual fees compare up to five Lightning Docs users.</p>
          <details>
            <summary>Pricing assumptions</summary>
            <p>Pay As You Go is modeled for one file; Professional for 2–10 files, Business for 11–25. The first-year estimate assumes 12 months at the same volume, both account fees paid in year one, and all files closing. Higher-volume ZapDocs pricing is not finalized.</p>
            <p>Sources: ZapDocs Proposed Commercial Pricing and Lightning Docs 2026 Loan Documents Pricing &amp; Terms. ZapDocs account fees reflect the updated proposed rates. Taxes, integrations, legal support and additional services are excluded. Confirm current pricing and terms.</p>
          </details>
        </div>
        <div className="zc-actions">
          <button type="button" className="zap-btn zap-btn-primary" onClick={onPricing}>View pricing</button>
          <button type="button" className="zap-btn zap-btn-ghost" onClick={onDemo}>Book a demo</button>
        </div>
      </div>
    </section>
  );
}


const ZAP_STATE_PATHS = [["AL","M353.5,268.3 L353.1,268.7 L351.9,269.0 L351.6,269.1 L353.5,268.3 Z M354.1,265.5 L354.3,265.3 L354.4,265.6 L354.1,265.5 Z M350.6,267.4 L347.9,210.4 L373.8,208.2 L381.0,233.7 L384.8,240.7 L382.8,245.9 L385.5,256.2 L358.3,259.1 L361.4,265.7 L360.6,267.4 L357.0,268.6 L354.6,268.9 L357.4,267.8 L354.3,263.2 L353.4,267.8 L350.6,267.4 Z"],["AR","M320.0,236.6 L290.2,237.9 L290.0,231.3 L285.5,230.3 L285.7,208.6 L283.7,195.0 L327.4,193.4 L328.4,195.7 L325.5,199.7 L331.9,199.2 L332.8,200.5 L328.0,206.7 L329.3,210.1 L327.1,213.8 L325.3,213.5 L324.7,219.2 L319.8,225.0 L320.0,236.6 Z"],["AZ","M113.0,246.4 L77.3,225.4 L81.6,221.9 L80.0,215.8 L83.5,208.5 L88.3,205.3 L84.8,197.0 L86.6,182.0 L92.3,183.9 L95.5,172.3 L143.5,180.2 L133.9,249.5 L113.0,246.4 Z"],["CA","M18.8,163.1 L21.5,156.8 L17.4,152.2 L17.1,147.0 L19.1,143.8 L20.9,148.2 L19.4,141.9 L21.3,141.0 L19.4,140.0 L18.0,143.4 L14.1,140.0 L15.5,136.8 L10.9,127.1 L13.0,115.9 L10.0,109.5 L16.9,96.3 L17.6,89.3 L54.4,99.8 L45.2,135.6 L85.1,195.4 L88.3,205.3 L84.9,206.9 L82.7,213.2 L80.3,214.6 L80.8,222.8 L54.0,219.9 L52.7,210.0 L47.4,203.0 L44.6,202.5 L44.4,198.8 L38.6,196.4 L35.3,191.6 L25.3,187.1 L27.0,180.2 L18.8,163.1 Z M19.5,143.9 L19.6,143.6 L19.5,144.0 L19.5,143.9 Z M13.3,143.6 L13.1,143.5 L13.2,143.4 L13.3,143.6 Z M19.2,143.3 L19.0,143.0 L19.2,143.1 L19.2,143.3 Z M32.7,205.7 L31.9,205.8 L31.7,205.2 L32.7,205.7 Z M37.6,204.3 L37.5,204.0 L37.8,204.0 L37.6,204.3 Z M35.3,196.7 L35.7,196.9 L36.1,196.9 L35.7,197.0 L35.3,196.7 Z M30.7,194.8 L33.3,196.2 L34.5,196.3 L32.0,196.6 L30.7,194.8 Z M28.2,196.4 L29.4,194.9 L29.9,196.2 L28.2,196.4 Z M25.3,193.8 L26.4,193.6 L26.9,194.4 L25.3,193.8 Z M41.2,213.0 L41.0,210.6 L42.5,213.7 L41.2,213.0 Z M44.0,206.5 L42.9,207.3 L41.9,205.2 L44.0,206.5 Z"],["CO","M211.3,187.1 L143.5,180.2 L150.3,131.2 L214.4,137.6 L211.3,187.1 Z"],["CT","M476.0,114.3 L476.4,113.7 L476.5,113.6 L476.0,114.3 Z M474.1,115.5 L472.5,102.4 L487.5,99.0 L489.4,106.2 L489.1,107.5 L479.8,110.4 L474.1,115.5 Z"],["DC","M447.9,147.3 L450.0,147.4 L449.1,148.8 L447.9,147.3 Z"],["DE","M462.1,149.0 L458.2,135.2 L460.2,133.3 L461.6,133.5 L460.1,136.0 L460.8,137.9 L468.5,149.0 L462.1,149.0 Z M460.7,136.4 L460.5,136.3 L460.5,136.2 L460.7,136.4 Z M460.7,136.1 L460.5,135.9 L460.6,135.8 L460.7,136.1 Z"],["FL","M386.1,272.4 L386.1,273.1 L385.0,272.6 L386.1,272.4 Z M386.4,273.1 L389.7,271.9 L387.9,273.1 L386.9,273.5 L386.4,273.1 Z M413.2,278.5 L397.1,265.9 L383.7,273.0 L382.7,269.7 L373.5,265.7 L359.9,267.7 L361.4,265.6 L358.3,259.1 L385.5,256.2 L387.3,259.6 L415.3,257.7 L416.2,260.2 L417.6,254.1 L423.2,254.8 L427.0,266.2 L436.3,279.0 L437.4,284.9 L445.8,299.5 L446.8,311.9 L444.6,318.9 L437.5,321.4 L433.2,313.5 L428.9,313.1 L426.5,307.7 L422.5,304.6 L423.3,301.2 L421.6,304.3 L414.9,295.1 L418.2,291.0 L417.8,290.3 L417.3,289.9 L416.4,291.1 L414.8,289.6 L414.9,294.2 L413.2,291.4 L413.2,290.5 L413.3,290.8 L413.6,289.0 L413.2,287.6 L414.1,283.6 L413.2,278.5 Z M391.6,270.2 L390.7,270.6 L391.7,269.9 L391.6,270.2 Z M414.6,294.4 L414.6,294.7 L414.6,294.4 L414.6,294.4 Z M417.8,291.0 L417.7,291.2 L417.7,291.0 L417.8,291.0 Z M417.6,290.5 L417.8,290.7 L417.7,290.7 L417.6,290.5 Z M413.3,290.1 L413.2,289.2 L413.0,288.6 L413.3,289.2 L413.3,290.1 Z M412.9,288.4 L412.9,288.1 L413.0,288.4 L412.9,288.4 Z M412.7,287.7 L412.7,286.9 L412.8,287.8 L412.7,287.7 Z M427.0,330.0 L426.6,329.5 L427.1,329.6 L427.0,330.0 Z M421.7,304.4 L424.7,307.1 L422.9,307.1 L421.7,304.4 Z M434.1,326.5 L435.9,327.4 L430.4,329.5 L434.1,326.5 Z M436.2,327.3 L436.5,327.0 L436.1,327.3 L436.2,327.3 Z M435.8,326.7 L435.4,326.1 L435.8,326.6 L435.8,326.7 Z M437.8,326.5 L438.9,325.9 L439.2,325.5 L440.0,325.2 L440.1,325.3 L438.3,326.5 L437.8,326.5 Z M440.3,325.0 L440.2,325.1 L440.1,325.1 L440.3,325.0 Z M441.3,324.6 L441.2,324.2 L441.4,324.2 L441.3,324.6 Z M442.2,323.3 L442.1,323.4 L442.2,323.3 L442.2,323.3 Z M443.7,321.9 L445.5,319.0 L446.8,315.0 L445.3,320.0 L443.5,322.5 L442.7,323.4 L441.5,324.3 L443.7,321.9 Z"],["GA","M387.2,259.4 L382.9,246.9 L384.8,240.7 L381.0,233.7 L373.8,208.2 L398.5,204.9 L396.8,209.1 L401.7,211.0 L405.8,217.1 L418.3,226.9 L423.8,237.1 L426.8,238.1 L423.7,242.1 L423.1,254.8 L416.9,254.7 L417.4,259.9 L415.3,257.7 L387.2,259.4 Z"],["IA","M275.1,144.6 L271.2,142.9 L270.8,133.9 L264.4,118.0 L266.2,113.2 L264.8,108.6 L312.6,107.5 L314.4,116.7 L317.7,117.9 L323.3,125.4 L321.8,130.6 L315.5,133.1 L316.6,138.8 L313.0,145.9 L309.7,143.3 L275.1,144.6 Z"],["ID","M80.9,106.1 L87.7,80.3 L85.3,76.8 L95.2,63.7 L92.2,53.7 L99.5,22.3 L107.3,24.0 L104.7,36.2 L106.0,43.3 L112.1,53.7 L115.7,55.0 L111.1,67.6 L112.8,69.3 L116.3,66.9 L117.6,68.4 L118.9,77.8 L121.5,79.5 L123.0,84.9 L128.3,83.2 L135.3,84.8 L136.5,82.3 L138.8,86.2 L134.0,116.3 L80.9,106.1 Z"],["IL","M324.4,172.6 L326.0,164.3 L321.0,164.1 L312.0,149.2 L312.7,143.9 L316.6,138.8 L315.5,133.1 L320.7,131.5 L323.1,127.8 L323.0,124.0 L318.3,119.7 L344.0,117.8 L347.3,127.0 L349.0,158.9 L350.8,163.7 L346.8,170.6 L346.8,179.7 L342.9,181.3 L343.4,185.1 L338.3,183.6 L336.9,186.7 L334.5,186.2 L332.6,178.3 L324.4,172.6 Z"],["IN","M346.9,172.6 L350.8,163.7 L349.0,158.9 L347.3,127.2 L371.9,124.0 L376.2,160.6 L370.4,161.9 L370.7,164.4 L365.6,172.1 L362.3,169.4 L360.1,174.1 L358.2,172.3 L355.6,175.2 L350.8,173.3 L347.5,176.1 L346.9,172.6 Z"],["KS","M283.6,188.8 L211.3,187.1 L213.6,150.0 L276.6,151.8 L280.6,153.9 L278.4,157.3 L283.4,162.2 L283.6,188.8 Z"],["KY","M333.9,193.0 L333.2,192.0 L333.9,192.1 L333.9,193.0 Z M347.9,191.9 L334.6,192.9 L336.9,190.6 L337.7,183.8 L343.4,185.1 L342.9,181.3 L346.8,179.7 L345.7,177.6 L347.9,174.1 L355.6,175.2 L358.1,172.3 L360.1,174.1 L362.3,169.4 L365.7,172.0 L370.7,164.4 L370.4,161.9 L376.2,160.6 L376.2,156.1 L387.1,161.2 L394.4,158.7 L399.4,168.2 L405.2,172.2 L395.4,183.6 L390.3,186.3 L347.5,189.7 L347.9,191.9 Z"],["LA","M316.8,277.4 L310.6,277.6 L312.9,279.0 L309.6,280.1 L292.2,277.5 L294.6,274.2 L294.0,268.3 L296.2,262.2 L290.4,250.5 L290.2,237.9 L320.4,237.2 L320.5,243.4 L323.0,244.6 L316.9,254.1 L316.0,261.9 L336.0,260.7 L335.0,265.0 L338.8,270.6 L335.6,273.6 L338.1,274.5 L339.4,271.8 L340.7,273.8 L342.2,272.9 L340.6,274.7 L341.9,275.6 L337.8,276.0 L339.7,277.4 L337.9,276.9 L337.5,278.9 L345.3,282.5 L341.1,285.9 L341.9,283.3 L336.1,281.5 L335.9,279.5 L332.7,284.2 L330.9,284.9 L331.6,283.1 L329.0,282.2 L325.6,285.4 L320.5,282.9 L322.3,282.0 L316.8,277.4 Z M314.8,280.6 L312.5,279.5 L316.0,279.5 L314.8,280.6 Z M324.6,285.3 L324.6,285.3 L324.4,285.2 L324.6,285.3 Z M329.6,284.9 L329.6,285.0 L328.7,284.6 L329.6,284.9 Z M335.5,281.7 L335.1,282.0 L335.0,282.0 L335.5,281.7 Z M345.7,276.1 L346.4,273.8 L345.7,271.7 L346.6,273.7 L345.7,276.1 Z M342.7,272.1 L340.9,272.0 L342.4,270.6 L342.7,272.1 Z M339.9,271.2 L339.7,271.0 L340.0,271.0 L339.9,271.2 Z"],["MA","M491.2,98.1 L472.4,102.4 L472.5,93.6 L489.8,89.8 L492.6,86.6 L496.1,88.8 L493.9,90.6 L493.7,94.1 L496.3,94.3 L500.6,99.0 L503.9,97.4 L501.0,94.8 L502.4,94.5 L505.0,98.7 L496.9,104.3 L498.8,99.9 L495.1,103.7 L491.2,98.1 Z M493.9,93.3 L494.0,93.6 L493.8,93.6 L493.9,93.3 Z M494.0,93.4 L494.2,93.3 L494.2,93.4 L494.0,93.4 Z M498.6,105.7 L498.5,105.9 L498.4,105.8 L498.6,105.7 Z M499.7,102.6 L501.5,103.8 L498.1,104.8 L499.7,102.6 Z M503.0,103.6 L502.8,103.6 L503.0,103.6 L503.0,103.6 Z M503.2,104.0 L506.1,103.5 L506.1,103.9 L504.8,104.3 L503.2,104.0 Z M497.5,101.9 L497.3,101.8 L497.3,101.7 L497.5,101.9 Z M494.2,93.8 L494.1,93.8 L494.2,93.6 L494.2,93.8 Z M494.4,93.2 L494.6,93.0 L494.6,93.2 L494.4,93.2 Z"],["MD","M457.6,156.6 L447.6,153.0 L450.0,147.4 L444.4,146.2 L439.7,140.4 L436.4,139.9 L433.2,142.8 L431.0,141.5 L425.4,148.1 L424.3,141.8 L458.2,135.2 L462.4,150.2 L468.5,149.0 L467.8,154.5 L462.1,157.3 L461.1,151.9 L459.9,153.9 L457.5,153.1 L457.7,149.0 L455.9,149.0 L456.8,146.8 L455.0,145.8 L456.7,144.6 L455.2,142.9 L457.2,139.9 L456.8,137.5 L452.7,142.8 L457.6,156.6 Z M454.1,142.2 L454.2,141.9 L454.3,141.9 L454.1,142.2 Z M460.9,157.0 L460.3,156.1 L461.0,156.2 L460.9,157.0 Z M460.1,154.3 L460.4,155.6 L459.6,154.1 L460.1,154.3 Z M455.5,148.1 L455.1,147.9 L455.3,147.7 L455.5,148.1 Z M455.0,141.5 L455.0,141.3 L455.0,141.5 L455.0,141.5 Z"],["ME","M494.7,84.7 L494.9,84.8 L494.8,84.8 L494.7,84.7 Z M490.8,81.3 L483.3,58.3 L485.4,58.7 L485.3,56.2 L486.8,56.3 L487.7,39.4 L491.4,28.6 L495.0,31.2 L499.8,27.5 L504.4,29.8 L509.0,45.9 L512.6,46.2 L513.2,49.9 L519.4,54.0 L517.4,57.4 L516.8,56.2 L512.9,59.3 L512.0,62.5 L510.9,61.0 L509.7,61.3 L510.1,64.4 L508.9,62.2 L507.4,63.0 L508.4,64.9 L506.3,64.3 L505.5,64.7 L505.3,62.7 L503.8,63.7 L504.5,68.2 L501.7,70.1 L499.0,74.3 L497.0,72.9 L495.8,74.4 L493.9,83.9 L490.8,81.3 Z M496.2,77.3 L496.1,77.2 L496.2,77.1 L496.2,77.3 Z M496.3,75.6 L496.1,75.7 L496.2,75.5 L496.3,75.6 Z M496.1,75.5 L496.0,75.4 L496.1,75.4 L496.1,75.5 Z M496.3,75.5 L496.4,75.1 L496.5,75.1 L496.3,75.5 Z M497.0,75.2 L496.9,75.3 L496.9,75.1 L497.0,75.2 Z M496.9,75.1 L496.8,75.0 L496.8,74.9 L496.9,75.1 Z M497.0,74.7 L496.8,74.8 L496.9,74.8 L497.0,74.7 Z M496.4,74.8 L496.6,74.3 L496.5,75.0 L496.4,74.8 Z M496.3,74.3 L496.1,74.6 L496.3,74.2 L496.3,74.3 Z M496.4,74.4 L496.3,74.4 L496.4,74.3 L496.4,74.4 Z M496.5,74.0 L496.5,74.1 L496.4,74.1 L496.5,74.0 Z M496.9,74.1 L497.1,74.2 L497.0,74.4 L496.9,74.1 Z M496.9,73.8 L497.0,73.9 L497.0,73.9 L496.9,73.8 Z M503.2,72.4 L503.4,72.3 L503.2,72.5 L503.2,72.4 Z M502.8,71.0 L503.0,71.2 L502.9,71.3 L502.8,71.0 Z M501.8,70.8 L501.7,70.7 L501.6,70.5 L501.8,70.8 Z M504.6,70.6 L504.5,70.8 L504.5,70.3 L504.6,70.6 Z M502.6,70.2 L502.2,70.5 L502.4,70.0 L502.6,70.2 Z M504.5,68.8 L504.6,69.3 L504.4,69.3 L504.5,68.8 Z M506.0,66.2 L506.1,68.2 L505.2,67.3 L506.0,66.2 Z M506.3,65.9 L505.8,65.5 L506.3,65.6 L506.3,65.9 Z M504.8,66.1 L504.6,64.1 L504.8,63.9 L505.1,64.3 L504.8,66.1 Z M506.3,64.5 L506.7,64.9 L506.2,64.6 L506.3,64.5 Z M506.8,70.4 L506.4,70.4 L506.5,70.0 L506.8,70.4 Z M508.4,66.9 L507.7,67.1 L508.0,66.7 L508.4,66.9 Z M508.9,66.4 L509.0,66.2 L509.0,66.4 L508.9,66.4 Z M510.0,65.9 L510.4,65.9 L510.2,66.0 L510.0,65.9 Z M509.8,65.4 L508.8,65.7 L509.3,65.1 L509.8,65.4 Z M508.2,65.4 L506.7,65.5 L506.9,64.7 L508.2,65.4 Z M508.8,65.1 L508.8,64.8 L509.1,65.1 L508.8,65.1 Z M510.2,64.8 L509.7,65.1 L510.1,64.7 L510.2,64.8 Z M508.5,64.3 L508.7,64.3 L508.8,64.4 L508.5,64.3 Z M510.4,63.9 L510.7,64.1 L510.4,64.2 L510.4,63.9 Z M508.8,63.1 L508.5,63.4 L508.7,62.9 L508.8,63.1 Z M508.0,63.8 L508.0,63.0 L508.4,63.7 L508.0,63.8 Z M511.1,62.2 L510.9,61.6 L510.9,61.3 L511.1,61.8 L511.1,62.2 Z M513.6,59.9 L513.2,59.8 L513.1,59.5 L513.6,59.9 Z M514.9,59.2 L515.6,59.6 L515.4,59.9 L514.9,59.2 Z M515.8,59.1 L515.6,59.5 L515.4,59.1 L515.8,59.1 Z M515.7,58.1 L515.6,58.5 L515.3,58.2 L515.7,58.1 Z"],["MI","M384.2,122.8 L353.6,126.0 L358.0,114.0 L353.9,102.8 L355.1,89.5 L360.5,82.6 L360.1,87.3 L360.7,88.0 L361.4,85.2 L361.3,88.2 L361.9,81.7 L365.7,79.7 L363.8,75.3 L366.8,74.7 L379.0,79.5 L381.0,90.8 L376.5,98.7 L377.1,99.7 L379.3,100.4 L381.7,96.4 L381.1,96.1 L386.7,94.3 L391.3,106.0 L391.1,110.9 L389.7,112.3 L390.0,110.3 L388.4,111.0 L384.2,122.8 Z M355.6,85.1 L356.1,85.5 L355.5,85.7 L355.6,85.1 Z M356.3,84.4 L356.9,83.8 L357.2,84.8 L356.3,84.4 Z M357.8,80.2 L357.8,80.8 L357.3,80.0 L357.8,80.2 Z M342.4,85.6 L342.2,82.4 L340.2,82.8 L340.7,78.7 L337.8,76.0 L320.2,72.2 L317.5,69.5 L337.2,56.9 L339.5,57.7 L335.4,60.5 L333.8,65.7 L336.2,63.3 L339.2,64.0 L343.5,68.4 L349.1,68.6 L353.4,65.3 L363.3,63.0 L363.3,66.6 L370.8,65.2 L370.2,69.5 L373.4,71.8 L367.0,71.4 L366.5,74.2 L359.7,71.7 L353.3,74.3 L350.9,78.8 L351.1,75.2 L347.8,78.2 L347.0,76.2 L342.4,85.6 Z M349.5,80.3 L349.7,80.1 L349.8,80.4 L349.5,80.3 Z M350.1,80.0 L350.1,80.1 L350.0,79.8 L350.1,80.0 Z M350.5,79.8 L350.5,79.6 L350.5,79.8 L350.5,79.8 Z M358.1,79.3 L358.3,79.7 L358.0,79.5 L358.1,79.3 Z M350.8,79.2 L350.5,79.0 L350.5,78.9 L350.8,79.2 Z M350.4,78.7 L350.1,78.8 L350.0,78.7 L350.4,78.7 Z M357.4,76.7 L357.3,77.0 L357.3,76.7 L357.4,76.7 Z M340.4,57.5 L340.0,57.5 L340.5,57.4 L340.4,57.5 Z M326.4,52.7 L330.9,49.4 L332.8,48.6 L329.0,52.5 L326.4,52.7 Z M360.8,86.8 L360.7,86.7 L360.8,86.7 L360.8,86.8 Z M359.6,75.9 L360.5,77.6 L359.4,78.1 L359.6,75.9 Z M358.6,76.1 L358.8,76.7 L358.6,76.8 L358.6,76.1 Z M358.5,75.8 L358.6,75.9 L358.5,75.8 L358.5,75.8 Z M360.1,75.0 L360.2,75.7 L359.9,75.0 L360.1,75.0 Z M359.2,75.3 L359.1,75.3 L359.1,75.2 L359.2,75.3 Z M361.0,75.5 L361.4,75.2 L361.2,75.6 L361.0,75.5 Z M359.3,74.9 L359.4,74.9 L359.3,75.0 L359.3,74.9 Z M365.3,74.0 L365.5,74.0 L365.5,74.1 L365.3,74.0 Z M369.9,74.5 L368.8,75.1 L367.9,74.2 L369.9,74.5 Z M367.8,74.2 L367.6,74.0 L367.9,74.2 L367.8,74.2 Z M367.3,73.7 L367.7,73.8 L367.6,73.9 L367.3,73.7 Z M367.7,72.5 L367.9,72.4 L367.9,72.6 L367.7,72.5 Z M367.2,72.6 L367.4,72.3 L367.5,72.4 L367.2,72.6 Z M373.9,70.4 L373.6,70.3 L373.7,70.2 L373.9,70.4 Z M372.7,70.4 L372.4,70.3 L372.6,70.1 L372.7,70.4 Z M374.0,70.1 L374.3,69.8 L374.5,70.1 L374.0,70.1 Z M377.7,99.6 L377.8,99.6 L377.7,99.7 L377.7,99.6 Z M380.9,96.5 L380.9,96.6 L380.8,96.5 L380.9,96.5 Z M380.5,94.8 L380.7,94.7 L380.6,94.8 L380.5,94.8 Z M380.7,82.2 L380.8,82.0 L381.1,82.2 L380.7,82.2 Z M379.6,80.5 L379.7,80.4 L379.7,80.5 L379.6,80.5 Z M374.6,70.9 L375.5,69.7 L377.1,71.0 L373.7,71.6 L374.6,70.9 Z M374.8,70.5 L374.5,70.5 L374.6,70.3 L374.8,70.5 Z"],["MN","M312.6,107.5 L266.1,108.6 L266.2,86.4 L262.7,82.6 L265.4,76.8 L260.1,41.2 L277.0,41.2 L277.0,36.6 L278.6,36.7 L281.2,44.3 L288.3,46.9 L295.2,45.3 L300.2,50.2 L302.7,48.4 L306.9,52.0 L312.4,49.3 L313.6,51.1 L324.1,51.4 L314.1,56.8 L301.6,69.1 L301.8,76.3 L297.0,80.9 L299.1,84.2 L298.0,92.7 L310.4,101.5 L312.6,107.5 Z"],["MO","M327.4,193.4 L283.7,195.0 L283.4,162.2 L278.5,157.4 L280.1,153.1 L275.7,151.4 L272.2,144.7 L309.7,143.3 L312.7,146.1 L313.5,154.1 L319.8,159.6 L320.8,163.7 L326.0,164.4 L324.1,172.2 L332.6,178.3 L334.4,186.1 L337.3,186.9 L336.5,191.7 L334.1,193.4 L333.1,192.1 L332.1,199.2 L325.5,199.7 L328.4,195.7 L327.4,193.4 Z"],["MS","M317.4,261.8 L315.6,258.8 L317.5,257.2 L316.9,254.1 L323.0,244.6 L320.5,243.4 L320.5,231.5 L318.7,231.7 L318.6,228.7 L320.6,228.7 L319.8,225.0 L324.7,219.2 L325.3,213.5 L348.0,210.5 L348.3,248.8 L350.6,267.7 L340.6,268.1 L338.3,270.7 L335.0,265.0 L336.0,260.7 L317.4,261.8 Z M343.6,269.4 L343.4,270.0 L342.7,269.7 L343.6,269.4 Z M344.9,269.8 L345.2,269.7 L345.7,269.4 L345.4,269.6 L344.9,269.8 Z M350.0,269.5 L350.7,269.4 L349.6,269.4 L350.0,269.5 Z M348.7,269.4 L347.3,269.1 L349.0,269.3 L348.7,269.4 Z"],["MT","M136.3,82.4 L135.3,84.8 L128.3,83.2 L123.0,84.9 L121.5,79.5 L118.9,77.8 L117.6,68.4 L116.3,66.9 L112.8,69.3 L111.1,67.6 L115.7,55.0 L112.1,53.7 L106.0,43.3 L104.7,36.2 L107.3,24.0 L151.7,32.2 L204.4,38.5 L200.3,87.2 L139.8,79.8 L138.8,86.2 L136.3,82.4 Z"],["NC","M398.5,204.9 L386.5,206.6 L386.5,203.7 L401.4,191.2 L402.3,192.5 L407.2,189.7 L409.9,186.6 L409.8,183.5 L465.8,173.7 L471.0,182.2 L465.6,174.5 L467.7,179.3 L463.4,177.4 L464.9,179.0 L461.1,179.2 L462.8,180.1 L460.3,181.7 L458.5,178.6 L459.4,182.7 L465.3,180.8 L466.5,184.9 L467.4,180.6 L469.5,184.6 L466.2,189.1 L462.8,189.2 L462.5,186.9 L461.9,189.2 L457.2,188.5 L463.3,190.5 L460.8,194.8 L457.9,193.2 L461.2,195.2 L463.8,192.7 L466.1,193.2 L464.2,197.6 L463.0,196.6 L464.3,198.1 L465.7,195.0 L468.0,192.1 L464.3,198.8 L459.6,198.7 L454.7,202.9 L452.0,210.6 L446.2,211.6 L432.9,202.0 L421.7,203.7 L418.7,200.1 L405.3,201.3 L398.5,204.9 Z M468.4,191.5 L472.3,188.4 L471.1,182.3 L472.6,189.1 L468.4,191.5 Z M470.1,182.1 L468.7,180.8 L469.6,181.0 L470.1,182.1 Z"],["ND","M265.3,78.6 L201.2,75.6 L204.4,38.5 L260.1,41.2 L265.3,78.6 Z"],["NE","M276.6,151.8 L213.6,150.0 L214.4,137.6 L196.0,136.3 L198.1,111.7 L247.8,114.5 L251.8,117.5 L258.4,116.3 L262.9,118.4 L266.6,121.2 L271.3,135.8 L271.2,142.9 L276.6,151.8 Z"],["NH","M479.5,92.0 L478.2,72.7 L481.7,68.9 L480.5,59.9 L483.3,58.3 L490.2,80.8 L493.7,84.1 L489.8,89.8 L479.5,92.0 Z M494.7,85.0 L494.8,84.9 L494.7,85.0 L494.7,85.0 Z"],["NJ","M468.0,140.1 L460.6,135.8 L466.8,127.8 L461.0,122.3 L463.8,113.2 L471.9,115.9 L470.0,122.8 L472.5,122.5 L473.2,124.5 L472.4,135.7 L468.8,142.7 L468.0,140.1 Z"],["NM","M196.8,247.9 L160.1,244.5 L160.7,247.2 L143.4,245.1 L142.7,250.6 L133.9,249.5 L143.5,180.2 L202.0,186.4 L196.8,247.9 Z"],["NV","M85.1,195.4 L45.2,135.6 L54.4,99.8 L107.2,111.7 L93.6,182.1 L92.2,184.0 L86.5,182.0 L85.1,195.4 Z"],["NY","M417.1,110.6 L423.3,103.6 L420.3,98.1 L440.1,93.7 L444.5,89.8 L443.1,86.2 L444.8,84.2 L443.0,84.9 L442.1,82.1 L449.2,72.4 L452.6,69.5 L465.2,66.6 L472.5,93.6 L472.2,102.0 L475.0,112.4 L473.1,114.3 L473.1,117.7 L485.9,110.4 L488.0,112.0 L489.9,110.5 L480.4,118.1 L472.8,121.5 L471.9,115.9 L460.8,112.3 L456.2,106.8 L416.9,114.5 L417.1,110.6 Z M442.1,85.7 L442.0,85.6 L442.2,85.6 L442.1,85.7 Z M442.9,85.6 L442.5,86.0 L442.9,85.5 L442.9,85.6 Z M441.9,84.1 L442.2,84.1 L441.9,84.2 L441.9,84.1 Z M442.4,84.1 L442.3,84.1 L442.4,83.9 L442.4,84.1 Z M470.2,120.9 L471.6,121.1 L470.1,122.7 L470.2,120.9 Z M471.5,119.8 L471.4,119.9 L471.5,119.8 L471.5,119.8 Z M473.5,117.4 L473.5,117.3 L473.5,117.5 L473.5,117.4 Z M473.4,116.9 L473.4,117.0 L473.3,117.0 L473.4,116.9 Z M487.8,110.6 L487.3,110.9 L487.4,110.6 L487.8,110.6 Z M486.6,109.8 L486.6,110.1 L486.5,110.1 L486.6,109.8 Z M487.9,108.4 L488.1,108.6 L487.8,108.8 L487.9,108.4 Z"],["OH","M381.8,159.7 L379.1,156.1 L375.6,156.7 L372.0,124.8 L384.2,122.8 L393.6,125.9 L400.1,123.6 L410.1,115.9 L412.8,132.3 L411.5,145.2 L404.7,150.7 L404.6,155.0 L401.9,154.2 L400.1,161.7 L397.8,162.4 L394.3,158.6 L390.8,161.1 L381.8,159.7 Z M391.0,123.3 L391.3,123.7 L390.9,123.6 L391.0,123.3 Z M390.2,122.9 L389.9,123.0 L390.3,122.9 L390.2,122.9 Z M390.0,122.6 L390.1,122.8 L389.9,122.7 L390.0,122.6 Z M389.9,122.2 L390.0,122.4 L389.8,122.4 L389.9,122.2 Z"],["OK","M248.8,223.9 L237.9,222.8 L236.3,219.8 L233.2,220.7 L229.9,218.2 L230.9,194.3 L201.6,192.6 L202.0,186.4 L283.6,188.8 L285.5,230.5 L278.0,226.4 L266.6,229.9 L260.2,226.5 L258.7,229.4 L257.8,227.0 L255.6,228.1 L253.2,226.0 L251.1,227.7 L248.8,223.9 Z"],["OR","M80.7,106.0 L17.6,89.3 L16.9,84.9 L17.6,78.5 L25.1,67.0 L34.4,40.0 L41.7,42.8 L42.8,49.8 L46.3,52.3 L50.8,51.5 L62.5,54.7 L75.2,54.2 L92.4,58.3 L94.9,61.9 L85.3,76.8 L87.7,80.3 L80.7,106.0 Z"],["PA","M414.7,143.5 L410.1,115.9 L416.3,111.2 L416.9,114.5 L456.1,106.8 L463.8,113.1 L461.0,122.3 L466.8,127.8 L461.5,133.5 L414.7,143.5 Z"],["RI","M492.0,107.9 L492.4,108.8 L492.0,109.0 L492.0,107.9 Z M489.2,106.7 L487.5,99.2 L491.2,98.1 L493.5,101.9 L491.6,102.2 L492.4,106.1 L489.2,106.7 Z M493.2,104.2 L493.3,104.2 L493.3,104.3 L493.2,104.2 Z M492.8,104.9 L492.7,103.3 L493.1,104.4 L492.8,104.9 Z M493.9,101.7 L495.1,103.7 L493.9,102.4 L494.1,104.2 L493.2,104.8 L493.4,104.4 L493.4,102.5 L493.9,101.7 Z M492.9,102.6 L493.1,102.6 L493.0,103.2 L492.9,102.6 Z M493.3,102.4 L493.2,102.3 L493.2,102.2 L493.3,102.4 Z"],["SC","M418.3,226.9 L401.7,211.0 L396.8,209.1 L398.5,204.9 L405.3,201.3 L418.0,200.1 L421.7,203.7 L432.9,202.0 L446.2,211.6 L442.7,214.9 L439.8,223.3 L429.6,231.5 L430.1,233.5 L427.3,234.1 L426.3,237.8 L423.8,237.1 L418.3,226.9 Z"],["SD","M247.8,114.5 L198.1,111.7 L201.2,75.6 L265.3,78.6 L262.7,82.6 L266.2,86.4 L264.8,109.2 L266.2,113.2 L264.4,118.0 L266.1,121.0 L258.4,116.3 L252.0,117.5 L247.8,114.5 Z"],["TN","M386.5,206.6 L326.9,211.9 L329.3,210.1 L328.0,207.1 L330.5,205.3 L329.9,202.7 L332.8,200.5 L333.4,193.0 L347.9,191.9 L347.5,189.7 L410.0,183.1 L407.2,189.7 L402.3,192.5 L401.4,191.2 L398.4,195.3 L390.1,199.6 L386.5,203.7 L386.5,206.6 Z"],["TX","M219.9,285.0 L211.8,276.2 L202.8,274.4 L198.9,275.9 L193.5,284.7 L190.2,283.8 L179.3,275.5 L176.0,263.4 L159.7,245.7 L196.8,247.9 L201.2,192.5 L230.9,194.3 L229.9,218.2 L233.2,220.7 L236.3,219.8 L237.9,222.8 L245.0,224.9 L248.8,223.9 L250.2,227.2 L257.8,227.0 L258.7,229.4 L260.2,226.5 L266.6,229.9 L278.0,226.4 L286.5,231.5 L290.0,231.3 L290.4,250.5 L296.2,262.2 L293.2,278.7 L283.2,282.9 L286.4,280.6 L283.2,280.8 L283.6,277.7 L281.2,278.8 L282.3,282.8 L279.1,286.0 L282.9,283.0 L283.8,283.3 L276.8,289.0 L266.0,294.9 L270.3,291.7 L264.8,292.7 L263.1,291.0 L265.7,294.2 L261.0,294.4 L261.4,296.9 L256.9,298.5 L259.0,298.3 L257.2,301.7 L256.7,301.7 L256.5,301.1 L256.2,301.0 L254.0,301.3 L256.4,303.2 L254.7,307.6 L251.5,307.2 L254.5,308.5 L252.8,313.6 L257.3,324.4 L254.2,325.8 L235.9,318.6 L232.1,310.8 L231.7,304.2 L223.5,295.2 L219.9,285.0 Z M257.3,323.1 L254.8,313.9 L254.8,309.8 L255.2,307.3 L257.7,301.7 L258.6,301.5 L260.5,298.0 L265.8,294.9 L259.6,300.2 L255.8,306.8 L255.0,312.8 L256.8,320.1 L257.3,323.1 Z M254.1,311.8 L253.9,311.7 L254.1,311.7 L254.1,311.8 Z M254.0,311.2 L254.0,311.6 L253.9,311.2 L254.0,311.2 Z M254.0,311.2 L253.9,311.1 L253.9,310.8 L254.0,311.2 Z M254.1,310.9 L254.1,310.7 L254.1,310.6 L254.1,310.9 Z M256.7,303.5 L256.8,303.4 L256.6,303.9 L256.7,303.5 Z M257.6,301.8 L256.7,301.9 L257.6,301.7 L257.6,301.8 Z M256.4,301.1 L256.4,301.2 L256.3,301.1 L256.4,301.1 Z M257.8,300.8 L257.9,301.0 L257.7,300.8 L257.8,300.8 Z M258.1,301.5 L258.5,300.9 L258.5,300.6 L258.6,300.8 L258.6,301.3 L258.1,301.5 Z"],["UT","M143.5,180.2 L95.5,172.3 L107.2,111.7 L134.0,116.3 L132.1,128.5 L150.3,131.2 L143.5,180.2 Z"],["VA","M395.4,183.6 L405.2,172.3 L408.6,176.0 L421.2,170.1 L425.1,155.9 L428.9,157.4 L430.6,151.7 L432.0,152.5 L435.5,146.8 L435.3,143.0 L440.9,146.2 L442.9,143.6 L448.8,147.9 L447.4,154.3 L450.0,153.6 L458.8,158.2 L458.3,161.9 L453.7,159.5 L459.1,162.3 L459.9,165.3 L458.4,164.5 L458.0,166.7 L460.4,169.1 L456.6,167.1 L454.0,167.7 L456.3,167.5 L459.2,170.9 L463.6,169.5 L465.8,173.7 L390.4,186.1 L395.4,183.6 Z M467.8,154.5 L463.4,167.4 L463.3,157.1 L467.8,154.5 Z M461.5,158.4 L461.2,158.4 L461.2,158.2 L461.5,158.4 Z M460.4,157.1 L460.8,157.2 L460.7,157.5 L460.4,157.1 Z"],["VT","M473.5,93.3 L470.4,84.1 L468.6,83.8 L465.2,66.6 L481.0,62.6 L481.7,68.9 L478.4,72.1 L477.7,81.7 L479.5,92.0 L473.5,93.3 Z"],["WA","M44.5,51.2 L41.7,42.8 L34.1,39.4 L35.5,35.0 L35.4,37.4 L37.6,34.8 L35.7,33.9 L35.9,31.8 L38.3,32.0 L36.5,30.3 L35.6,31.5 L36.5,13.1 L41.6,17.5 L48.7,19.4 L49.8,22.1 L51.7,21.3 L51.6,24.0 L49.2,26.0 L49.8,24.7 L49.7,24.1 L45.4,28.9 L52.2,23.8 L52.2,25.8 L51.5,25.8 L50.0,31.2 L49.3,29.9 L47.9,32.1 L48.2,29.7 L47.4,30.6 L47.1,31.9 L48.4,33.0 L52.0,31.0 L55.1,23.4 L54.4,20.5 L54.1,22.6 L53.2,21.3 L54.8,19.8 L53.9,17.6 L52.7,17.0 L54.6,17.5 L55.4,16.1 L54.1,10.6 L99.5,22.3 L92.4,58.3 L75.2,54.2 L56.0,54.2 L53.2,51.9 L44.5,51.2 Z M48.9,32.5 L48.9,32.5 L49.0,32.4 L48.9,32.5 Z M48.3,32.7 L48.4,32.0 L48.6,32.2 L48.3,32.7 Z M48.7,32.0 L48.7,31.5 L49.0,31.9 L48.7,32.0 Z M49.3,31.2 L49.3,31.9 L49.0,31.0 L49.3,31.2 Z M47.6,30.9 L47.6,30.7 L47.7,30.7 L47.6,30.9 Z M49.9,20.4 L50.0,20.5 L49.6,20.5 L49.9,20.4 Z M50.1,14.3 L50.6,16.6 L49.4,14.2 L50.1,14.3 Z M50.6,14.4 L50.5,14.5 L50.5,14.4 L50.6,14.4 Z M49.7,13.8 L50.0,14.0 L50.2,14.1 L49.7,13.8 Z M51.2,13.7 L50.7,13.4 L51.2,13.3 L51.2,13.7 Z M49.8,13.6 L49.3,13.2 L50.1,13.8 L49.8,13.6 Z M51.4,28.7 L51.8,30.4 L50.4,30.7 L51.4,28.7 Z M51.4,28.5 L51.2,28.2 L51.4,28.3 L51.4,28.5 Z M54.3,23.1 L54.2,23.2 L54.2,23.1 L54.3,23.1 Z M52.6,22.6 L53.9,22.8 L53.5,24.3 L52.3,23.2 L51.4,19.7 L53.3,17.9 L52.6,22.6 Z M54.2,16.7 L54.2,16.6 L54.2,16.6 L54.2,16.7 Z M50.9,16.5 L52.4,16.4 L51.8,17.3 L50.9,16.5 Z M53.4,16.4 L54.0,16.3 L54.0,16.6 L53.4,16.4 Z M52.9,15.6 L53.4,15.9 L52.9,16.1 L52.9,15.6 Z M52.1,15.5 L52.5,15.9 L52.2,16.0 L52.1,15.5 Z M54.0,15.6 L54.1,15.5 L54.1,15.6 L54.0,15.6 Z M53.4,15.3 L53.6,15.2 L53.6,15.4 L53.4,15.3 Z M52.4,15.3 L52.3,15.2 L52.4,15.2 L52.4,15.3 Z M51.1,15.5 L50.7,14.9 L51.6,15.2 L51.1,15.5 Z M54.4,15.2 L54.3,15.1 L54.3,15.0 L54.4,15.2 Z M53.6,13.7 L54.1,15.1 L53.5,14.0 L53.6,13.7 Z M52.0,13.6 L52.0,13.9 L50.7,14.3 L52.0,13.6 Z M53.1,14.0 L53.0,14.2 L53.0,14.1 L53.1,14.0 Z M52.6,13.4 L52.7,13.5 L52.6,13.4 L52.6,13.4 Z M52.4,13.1 L52.0,13.1 L52.1,13.0 L52.4,13.1 Z M51.9,12.8 L51.7,12.6 L52.0,12.7 L51.9,12.8 Z M51.5,10.2 L52.0,10.0 L52.0,10.3 L51.5,10.2 Z"],["WI","M310.5,101.7 L298.0,92.7 L299.1,84.2 L297.0,80.9 L301.8,76.3 L303.0,68.0 L313.5,64.9 L313.0,69.5 L314.7,68.1 L320.2,72.2 L337.8,76.0 L340.7,78.7 L340.2,82.8 L342.2,82.4 L343.1,85.8 L340.0,92.8 L348.2,83.0 L343.1,100.7 L344.0,117.8 L318.4,119.4 L314.4,116.7 L314.2,110.4 L310.5,101.7 Z M314.5,66.4 L314.5,66.1 L314.7,65.9 L314.5,66.4 Z M314.9,65.1 L314.3,65.0 L314.5,64.8 L314.9,65.1 Z M314.1,64.8 L314.0,64.7 L314.1,64.7 L314.1,64.8 Z M312.6,64.9 L312.9,64.5 L312.9,64.9 L312.6,64.9 Z M313.5,64.6 L313.3,64.6 L313.3,64.5 L313.5,64.6 Z M314.5,64.2 L314.1,64.1 L314.3,64.0 L314.5,64.2 Z M314.5,63.4 L314.5,63.6 L314.5,63.4 L314.5,63.4 Z M314.4,67.4 L315.5,65.9 L316.0,66.1 L314.4,67.4 Z M315.1,65.6 L315.1,65.8 L314.9,65.8 L315.1,65.6 Z M316.6,65.9 L317.0,65.5 L317.0,65.5 L316.6,65.9 Z M316.2,65.4 L315.4,65.0 L316.4,64.7 L316.2,65.4 Z M315.2,64.9 L315.2,64.6 L315.4,64.6 L315.2,64.9 Z M314.9,64.6 L314.8,64.3 L315.1,64.4 L314.9,64.6 Z M315.4,64.3 L315.6,64.3 L315.5,64.5 L315.4,64.3 Z M316.1,64.1 L315.9,64.3 L315.9,63.8 L316.1,64.1 Z M315.3,64.0 L315.2,63.9 L315.2,63.8 L315.3,64.0 Z M315.0,64.1 L314.9,63.8 L315.2,63.7 L315.0,64.1 Z M317.3,63.9 L316.9,63.4 L317.3,63.3 L317.3,63.9 Z M315.7,63.5 L315.7,63.5 L315.7,63.6 L315.7,63.5 Z M343.9,86.1 L343.9,86.1 L343.8,86.1 L343.9,86.1 Z M345.2,84.8 L344.8,84.3 L345.1,84.1 L345.2,84.8 Z M348.3,82.7 L348.3,82.6 L348.4,82.7 L348.3,82.7 Z M348.8,82.7 L348.3,81.2 L349.4,81.1 L348.8,82.7 Z"],["WV","M409.7,175.7 L399.4,168.2 L397.7,162.4 L401.3,159.5 L401.9,154.2 L404.6,155.0 L404.7,150.7 L411.5,145.2 L411.9,132.6 L414.7,143.5 L424.3,141.8 L425.3,148.1 L431.0,141.5 L433.2,142.8 L436.4,139.9 L439.8,140.5 L440.9,146.2 L435.3,143.0 L435.5,146.8 L432.0,152.5 L430.6,151.7 L428.9,157.4 L425.1,155.9 L421.1,170.2 L409.7,175.7 Z"],["WY","M196.0,136.3 L132.1,128.5 L139.8,79.8 L200.1,87.2 L196.0,136.3 Z"]];
const ZAP_STATE_DOCUMENTS = {
  FL: { name: "Florida", status: "available", documents: ["Promissory Note", "Mortgage", "Closing Package", "Servicing Agreement", "Lender Disclosures"] },
  CA: { name: "California", status: "available", documents: ["Promissory Note", "Deed of Trust", "Closing Package", "Servicing Agreement", "Lender Disclosures", "Editable MLDS RE 882 / RE 885 (eligible plans)"] },
  TN: { name: "Tennessee", status: "available", documents: ["Promissory Note", "Deed of Trust", "Combined Closing Package"] },
  TX: { name: "Texas", status: "available", documents: ["Secured Promissory Note", "Deed of Trust", "Loan & Security Agreement", "Guaranty", "Exhibit A — Legal Description", "Combined Document Package"] },
  GA: { name: "Georgia", status: "available", documents: ["Secured Promissory Note", "Security Deed", "Loan & Security Agreement", "Guaranty", "Exhibit A — Legal Description", "Combined Document Package"] },
};

function ZapStateDocumentMap() {
  const [selected, setSelected] = useState("FL");
  const active = ZAP_STATE_DOCUMENTS[selected];
  return (
    <div className="zap-library-panel zap-state-library">
      <style>{`
        .zap-state-library .zsm-map { width:100%; height:auto; display:block; overflow:visible; margin:8px 0 12px; }
        .zap-state-library .zsm-state { fill:#232d54; stroke:#536185; stroke-width:1; stroke-linejoin:round; }
        .zap-state-library .zsm-state.available { fill:#536cff; stroke:#a0b5ff; cursor:pointer; animation:zsm-pulse 3s ease-in-out infinite; }
        .zap-state-library .zsm-state.available.selected { fill:#8499ff; stroke:#fff; stroke-width:1.7; filter:drop-shadow(0 0 7px #6884ff); }
        .zap-state-library .zsm-state.available:hover, .zap-state-library .zsm-state.available:focus-visible { fill:#aabaff; stroke:white; outline:none; }
        @keyframes zsm-pulse { 0%,100% { filter:drop-shadow(0 0 2px #526cff); } 50% { filter:drop-shadow(0 0 8px #829aff); } }
        .zap-state-library .zsm-state.selected { animation:none; }
        .zap-state-library .zsm-tabs { display:flex; flex-wrap:wrap; gap:8px; margin:15px 0 20px; }
        .zap-state-library .zsm-tabs button { border:1px solid #52618b; background:#20294d; color:#e7edff; padding:9px 13px; border-radius:999px; cursor:pointer; font-size:13px; font-weight:650; }
        .zap-state-library .zsm-tabs button[aria-pressed="true"] { background:#302dfb; border-color:#899cff; color:white; }
        .zap-state-library .zsm-tabs button:focus-visible { outline:2px solid white; outline-offset:3px; }
        .zap-state-library .zsm-legend { display:flex; flex-wrap:wrap; gap:12px 16px; color:#d5def3; font-size:12px; line-height:1.5; }
        .zap-state-library .zsm-legend span { display:inline-flex; align-items:center; gap:7px; }
        .zap-state-library .zsm-legend i { width:9px;height:9px;border-radius:50%;display:inline-block;flex-shrink:0; }
        .zap-state-library .zsm-docs { border-top:1px solid #394466; padding-top:18px; min-height:140px; }
        .zap-state-library .zsm-docs h3 { color:white; font-size:18px; margin:0 0 8px; }
        .zap-state-library .zsm-status { color:#c5d5ff; margin:0 0 12px; font-size:12px; line-height:1.5; font-weight:700; }
        @media(prefers-reduced-motion:reduce) { .zap-state-library .zsm-state.available { animation:none; } }
      `}</style>
      <div className="zap-library-heading">Explore documents by state</div>
      <p className="zap-library-note" style={{marginTop:0}}>Select a highlighted state to explore its document package and availability.</p>
      <svg className="zsm-map" viewBox="0 0 580 340" aria-label="Interactive map of contiguous U.S. states showing available document workflows">
        {ZAP_STATE_PATHS.map(([code, path]) => {
          const item = ZAP_STATE_DOCUMENTS[code];
          const title = item ? `${item.name} — available workflow` : `${code} — not currently available`;
          return <path key={code} d={path} className={`zsm-state${item ? " "+item.status : ""}${selected === code ? " selected" : ""}`}
            {...(item ? {role:"button", tabIndex:0, "aria-label":title, "aria-pressed":selected===code, onClick:()=>setSelected(code), onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelected(code);}}} : {})}>
            <title>{title}</title>
          </path>;
        })}
      </svg>
      <div className="zsm-legend" aria-label="State availability legend">
        <span><i aria-hidden="true" style={{background:"#728aff",boxShadow:"0 0 8px #728aff"}}/>Available</span>
        <span><i aria-hidden="true" style={{background:"#536185"}}/>Not yet available</span>
      </div>
      <div className="zsm-tabs" aria-label="Choose a state to explore">
        {Object.entries(ZAP_STATE_DOCUMENTS).map(([code, state])=><button type="button" key={code} aria-pressed={selected===code} onClick={()=>setSelected(code)}>{state.name}</button>)}
      </div>
      <div className="zsm-docs" aria-live="polite">
        <h3>{active.name} documents</h3>
        <p className="zsm-status">Available document workflow</p>
        <ul className="zap-library-pills">{active.documents.map(name=><li key={name}>{name}</li>)}</ul>
      </div>
      <p className="zap-library-note">Document availability varies by loan and package. Some documents are included in the combined file rather than offered separately. All packages, including any draft-marked templates, require independent review before use.</p>
    </div>
  );
}

const STATE_GUIDES = [
  [
    "/california-loan-documents",
    "California loan documents"
  ],
  [
    "/florida-loan-documents",
    "Florida loan documents"
  ],
  [
    "/tennessee-loan-documents",
    "Tennessee loan documents"
  ],
  [
    "/texas-loan-documents",
    "Texas loan documents"
  ],
  [
    "/georgia-loan-documents",
    "Georgia loan documents"
  ],
  [
    "/california-mlds-generator",
    "California MLDS 882 / 885"
  ]
];

function ZapDocsLanding({ onLaunch, onPricing, onDemo }) {
  useHomeSeo();
  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="zap-landing">
      <style>{`
        :root {
          --zap-ink: #0b1d2c;
          --zap-navy: #0a2238;
          --zap-navy-2: #102f49;
          --zap-blue: #302dfb;
          --zap-blue-dark: #2623d6;
          --zap-sky: #dce9ff;
          --zap-mint: #dce6ff;
          --zap-paper: #f7f8f6;
          --zap-line: #dbe2e8;
          --zap-muted: #5f6f7c;
          --zap-white: #ffffff;
        }

        .zap-landing {
          min-height: 100vh;
          background: var(--zap-paper);
          color: var(--zap-ink);
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
          overflow-x: clip;
        }

        .zap-landing .zap-beta-banner {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
          padding: 8px 18px;
          background: #101031;
          color: #fff;
          font-size: 13px;
          line-height: 1.5;
          text-align: center;
        }
        .zap-landing .zap-beta-label {
          background: #aebaff;
          color: #101031;
          border-radius: 999px;
          padding: 2px 9px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .08em;
        }
        .zap-landing .zap-beta-banner button {
          border: 0;
          padding: 0;
          background: transparent;
          color: #aebaff;
          font: inherit;
          font-weight: 650;
          cursor: pointer;
        }
        .zap-landing .zap-beta-banner button:hover { text-decoration: underline; }
        .zap-landing .zap-beta-banner button:focus-visible { outline: 2px solid #aebaff; outline-offset: 4px; }
        @media (max-width: 600px) {
          .zap-landing .zap-beta-banner { gap: 5px 8px; font-size: 12px; }
        }

        .zap-landing > .zap-nav-wrap { position: sticky; top: 0; z-index: 1000; }
        .zap-landing section[id] { scroll-margin-top: 90px; }
        .zap-landing * { box-sizing: border-box; }
        .zap-landing button, .zap-landing input { font: inherit; }


        .zap-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          color: var(--zap-ink);
          text-decoration: none;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.04em;
          cursor: pointer;
        }

        .zap-brand-mark {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          color: #fff;
          background: var(--zap-navy);
          box-shadow: inset 0 0 0 1px rgba(255,255,255,.13);
          font-size: 17px;
        }


        .zap-btn {
          border: 0;
          border-radius: 999px;
          min-height: 46px;
          padding: 0 20px;
          font-weight: 750;
          cursor: pointer;
          transition: transform .18s ease, background .18s ease, box-shadow .18s ease;
        }

        .zap-btn:hover { transform: translateY(-1px); }

        .zap-btn-primary {
          color: #fff;
          background: var(--zap-blue);
          box-shadow: 0 10px 24px rgba(48,45,251,.22);
        }
        .zap-btn-primary:hover { background: var(--zap-blue-dark); }

        .zap-btn-dark {
          color: #fff;
          background: var(--zap-navy);
          box-shadow: 0 12px 30px rgba(10,34,56,.18);
        }

        .zap-btn-ghost {
          color: var(--zap-ink);
          background: #fff;
          border: 1px solid var(--zap-line);
        }


        .zap-hero {
          position: relative;
          padding: 78px 28px 74px;
        }

        .zap-hero::before {
          content: "";
          position: absolute;
          inset: 0 0 auto 0;
          height: 72%;
          background:
            radial-gradient(circle at 76% 10%, rgba(80, 140, 255, .17), transparent 25%),
            radial-gradient(circle at 20% 20%, rgba(169, 186, 255, .24), transparent 22%);
          pointer-events: none;
        }

        .zap-hero-inner {
          position: relative;
          max-width: 1220px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(0, .93fr) minmax(0, 1.07fr);
          gap: 54px;
          align-items: center;
        }

        .zap-kicker {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 12px;
          border: 1px solid #cfd8e2;
          border-radius: 999px;
          background: rgba(255,255,255,.72);
          color: #415563;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .08em;
          text-transform: uppercase;
        }

        .zap-kicker-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #302dfb;
          box-shadow: 0 0 0 4px rgba(48,45,251,.12);
        }

        .zap-hero h1 {
          margin: 22px 0 22px;
          max-width: 680px;
          font-size: clamp(48px, 6.1vw, 84px);
          line-height: .96;
          letter-spacing: -.065em;
          font-weight: 820;
        }

        .zap-hero h1 span { color: var(--zap-blue); }

        .zap-hero-copy {
          max-width: 620px;
          margin: 0;
          color: var(--zap-muted);
          font-size: 19px;
          line-height: 1.62;
        }

        .zap-hero-actions {
          margin-top: 30px;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .zap-hero-note {
          margin-top: 18px;
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
          color: #6d7b86;
          font-size: 13px;
          font-weight: 600;
        }

        .zap-check::before {
          content: "✓";
          margin-right: 7px;
          color: #3026c8;
          font-weight: 900;
        }

        .zap-product-stage {
          position: relative;
          padding: 14px 0 16px;
        }

        .zap-product-glow {
          position: absolute;
          width: 370px;
          height: 370px;
          border-radius: 50%;
          right: -70px;
          bottom: -90px;
          background: #b8cef9;
          filter: blur(70px);
          opacity: .37;
        }

        .zap-hero-photo-card {
          position: relative;
          z-index: 2;
          min-height: 520px;
          overflow: hidden;
          border-radius: 28px;
          border: 1px solid rgba(170,186,199,.75);
          background: #fff;
          box-shadow: 0 34px 80px rgba(11,29,44,.18);
        }

        .zap-hero-photo {
          width: 100%;
          height: 520px;
          display: block;
          object-fit: contain;
          object-position: center top;
          background: #ffffff;
        }

        .zap-photo-overlay {
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 17px 18px;
          border: 1px solid rgba(255,255,255,.38);
          border-radius: 16px;
          background: rgba(10,34,56,.86);
          backdrop-filter: blur(12px);
          color: #fff;
          box-shadow: 0 14px 34px rgba(0,0,0,.18);
        }

        .zap-photo-overlay strong {
          display: block;
          font-size: 14px;
          letter-spacing: -.01em;
        }

        .zap-photo-overlay span {
          display: block;
          margin-top: 4px;
          color: #cdd9e2;
          font-size: 11px;
          line-height: 1.4;
        }

        .zap-photo-badge {
          flex: 0 0 auto;
          padding: 7px 10px;
          border-radius: 999px;
          background: #e8edff;
          color: #3026c8;
          font-size: 9px;
          font-weight: 850;
          text-transform: uppercase;
          letter-spacing: .06em;
        }

        .zap-real-app {
          margin: 0 0 42px;
          overflow: hidden;
          border-radius: 24px;
          border: 1px solid #d8e0e6;
          background: #fff;
          box-shadow: 0 24px 60px rgba(11,29,44,.13);
        }

        .zap-real-app-top {
          display: flex;
          align-items: center;
          gap: 7px;
          height: 44px;
          padding: 0 15px;
          background: #f2f4f6;
          border-bottom: 1px solid #dfe5ea;
        }

        .zap-real-app-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #c6ced5;
        }

        .zap-real-app-label {
          margin-left: 7px;
          color: #74838e;
          font-size: 11px;
          font-weight: 650;
        }

        .zap-real-app img {
          display: block;
          width: 100%;
          height: auto;
        }

        .zap-real-app-caption {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 16px 18px;
          border-top: 1px solid #e7ebee;
          color: #61717d;
          font-size: 12px;
          line-height: 1.45;
        }

        .zap-real-app-caption strong {
          color: var(--zap-ink);
          font-size: 13px;
        }

        .zap-window {
          position: relative;
          z-index: 2;
          overflow: hidden;
          border-radius: 26px;
          border: 1px solid rgba(170,186,199,.75);
          background: #fff;
          box-shadow: 0 34px 80px rgba(11,29,44,.18);
          transform: rotate(1deg);
        }

        .zap-window-top {
          height: 46px;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 0 16px;
          background: #f1f4f6;
          border-bottom: 1px solid #e0e5e8;
        }

        .zap-window-dot { width: 9px; height: 9px; border-radius: 50%; background: #c3ccd3; }
        .zap-window-url {
          margin-left: 8px;
          height: 26px;
          flex: 1;
          max-width: 280px;
          border-radius: 8px;
          background: #fff;
          border: 1px solid #dfe5ea;
          display: flex;
          align-items: center;
          padding: 0 10px;
          color: #8a98a4;
          font-size: 11px;
        }

        .zap-demo {
          min-height: 490px;
          display: grid;
          grid-template-columns: 155px 1fr;
          background: #fbfcfc;
        }

        .zap-demo-side {
          background: var(--zap-navy);
          color: #fff;
          padding: 22px 16px;
        }

        .zap-demo-logo {
          font-weight: 800;
          font-size: 15px;
          margin-bottom: 28px;
        }

        .zap-demo-new {
          width: 100%;
          border: 1px solid rgba(255,255,255,.18);
          background: rgba(255,255,255,.08);
          color: #fff;
          border-radius: 10px;
          padding: 9px 10px;
          font-size: 11px;
          text-align: left;
        }

        .zap-demo-tab {
          margin-top: 10px;
          padding: 10px;
          border-radius: 10px;
          background: rgba(112,151,255,.18);
          font-size: 10px;
          color: #dce7ff;
        }

        .zap-demo-main { padding: 24px; }

        .zap-demo-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 20px;
        }

        .zap-demo-title { font-size: 18px; font-weight: 800; letter-spacing: -.02em; }
        .zap-demo-sub { margin-top: 4px; font-size: 10px; color: #738390; }
        .zap-state-pill {
          padding: 7px 10px;
          border-radius: 999px;
          background: #e5edff;
          color: #3155c2;
          font-size: 9px;
          font-weight: 800;
        }

        .zap-demo-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .zap-demo-card {
          border: 1px solid #e0e6eb;
          background: #fff;
          border-radius: 13px;
          padding: 14px;
        }

        .zap-demo-label {
          margin-bottom: 9px;
          font-size: 9px;
          font-weight: 800;
          color: #60717e;
          text-transform: uppercase;
          letter-spacing: .06em;
        }

        .zap-demo-input {
          height: 29px;
          border-radius: 8px;
          border: 1px solid #d8e0e6;
          background: #fbfcfd;
          padding: 0 8px;
          display: flex;
          align-items: center;
          color: #253744;
          font-size: 9px;
          margin-top: 6px;
        }

        .zap-demo-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1px solid #e4e9ed;
        }

        .zap-demo-save {
          height: 29px;
          padding: 0 12px;
          border-radius: 8px;
          background: #eef1f3;
          color: #60717e;
          font-size: 9px;
          display: flex;
          align-items: center;
        }

        .zap-demo-generate {
          height: 31px;
          padding: 0 13px;
          border-radius: 8px;
          background: var(--zap-blue);
          color: #fff;
          font-size: 9px;
          font-weight: 800;
          display: flex;
          align-items: center;
          box-shadow: 0 7px 18px rgba(63,109,246,.24);
        }

        .zap-proof {
          max-width: 1220px;
          margin: 0 auto;
          padding: 18px 28px 78px;
        }

        .zap-proof-box {
          display: grid;
          grid-template-columns: 1.2fr repeat(3, 1fr);
          border: 1px solid var(--zap-line);
          border-radius: 22px;
          overflow: hidden;
          background: #fff;
        }

        .zap-proof-cell {
          min-height: 126px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          border-left: 1px solid var(--zap-line);
        }
        .zap-proof-cell:first-child { border-left: 0; }
        .zap-proof-cell strong { font-size: 27px; letter-spacing: -.04em; }
        .zap-proof-cell span { margin-top: 7px; color: var(--zap-muted); font-size: 13px; line-height: 1.45; }
        .zap-proof-intro strong { font-size: 17px; line-height: 1.35; letter-spacing: -.02em; }

        .zap-section {
          padding: 96px 28px;
        }

        .zap-section-inner { max-width: 1220px; margin: 0 auto; }
        .zap-section-soft { background: #eef2f1; }
        .zap-section-dark { background: var(--zap-navy); color: #fff; }

        .zap-section-head {
          display: grid;
          grid-template-columns: .9fr 1.1fr;
          gap: 40px;
          align-items: end;
          margin-bottom: 46px;
        }

        .zap-eyebrow {
          color: var(--zap-blue);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: .1em;
          text-transform: uppercase;
          margin-bottom: 14px;
        }

        .zap-section h2 {
          margin: 0;
          font-size: clamp(38px, 4.4vw, 64px);
          line-height: 1.02;
          letter-spacing: -.055em;
        }

        .zap-section-lead {
          color: var(--zap-muted);
          font-size: 17px;
          line-height: 1.7;
          max-width: 620px;
          margin: 0 0 4px auto;
        }

        .zap-section-dark .zap-section-lead { color: #b8c7d2; }
        .zap-section-dark .zap-eyebrow { color: #91b1ff; }

        .zap-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .zap-card {
          min-height: 310px;
          border-radius: 22px;
          border: 1px solid var(--zap-line);
          background: #fff;
          padding: 27px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .zap-card-number {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #edf2ff;
          color: var(--zap-blue);
          font-weight: 850;
          font-size: 13px;
        }

        .zap-card h3 {
          margin: 27px 0 12px;
          font-size: 25px;
          letter-spacing: -.035em;
        }

        .zap-card p {
          margin: 0;
          color: var(--zap-muted);
          font-size: 14px;
          line-height: 1.65;
        }

        .zap-card-visual {
          margin-top: auto;
          padding-top: 25px;
        }

        .zap-mini-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 12px;
          border: 1px solid #e1e6ea;
          border-radius: 11px;
          font-size: 10px;
          margin-top: 7px;
          color: #435662;
          background: #fbfcfd;
        }

        .zap-mini-pill {
          padding: 4px 7px;
          border-radius: 999px;
          background: #e8edff;
          color: #3026c8;
          font-weight: 800;
        }

        .zap-feature-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; }
        .zap-feature-card { --accent:#7045d9; position:relative; isolation:isolate; min-height:440px; padding:30px 28px 0; border-radius:22px; background:var(--accent); color:#fff; display:flex; flex-direction:column; overflow:hidden; transition:transform .25s ease,box-shadow .25s ease; }
        .zap-feature-card:nth-child(2) { --accent:#2459e8; }
        .zap-feature-card:nth-child(3) { --accent:#bd4b3c; }
        .zap-feature-card::before { content:""; position:absolute; inset:0; z-index:-1; background:radial-gradient(ellipse at 100% 0%,rgba(255,255,255,.16),transparent 65%); pointer-events:none; }
        .zap-feature-card:hover { transform:translateY(-5px); box-shadow:0 18px 35px rgba(15,23,60,.16); }
        .zap-feature-kicker { display:flex; align-items:center; gap:11px; font-size:11px; font-weight:800; letter-spacing:.13em; text-transform:uppercase; }
        .zap-feature-kicker svg { width:26px; height:26px; flex:none; }
        .zap-feature-card h3 { margin:20px 0 10px; font-size:clamp(27px,2.5vw,37px); font-weight:750; line-height:1.12; letter-spacing:-.045em; color:#fff; }
        .zap-feature-card p { margin:0 0 22px; color:#fff; font-size:14px; line-height:1.55; }
        .zap-feature-stage { margin:auto -28px 0 0; padding:18px 0 0 17px; background:rgba(255,255,255,.24); border-radius:12px 0 0 0; min-height:210px; display:flex; align-items:flex-end; gap:10px; overflow:hidden; }
        .zap-feature-window { flex:1; min-width:0; background:#fff; color:#192343; padding:13px; border-radius:10px 0 0 0; box-shadow:0 8px 22px #17234a22; font-size:11px; transform:translateY(8px); transition:transform .35s cubic-bezier(.2,.7,.2,1); }
        .zap-feature-card:hover .zap-feature-window { transform:translateY(0); }
        .zap-feature-window-top { display:flex; justify-content:space-between; align-items:center; gap:6px; font-weight:750; margin-bottom:12px; }
        .zap-feature-sample { font-size:9px; color:#64748b; font-weight:500; }
        .zap-feature-amount { font-size:25px; letter-spacing:-.05em; font-weight:800; margin:5px 0 12px; }
        .zap-feature-fields { display:grid; grid-template-columns:1fr 1fr; gap:7px; }
        .zap-feature-field { border:1px solid #e5e9f2; padding:8px; border-radius:6px; min-width:0; }
        .zap-feature-field span { display:block; color:#64748b; font-size:9px; margin-bottom:4px; }
        .zap-feature-field strong { font-size:11px; }
        .zap-feature-status { margin-top:10px; color:#3026c8; font-weight:700; font-size:10px; }
        .zap-feature-state { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:8px; margin:5px 0; border-radius:6px; background:#f1f5ff; }
        .zap-feature-state strong { color:#254db4; font-size:10px; }
        .zap-feature-bars { display:flex; align-items:flex-end; gap:6px; height:37px; margin-top:8px; }
        .zap-feature-bars i { flex:1; border-radius:3px 3px 0 0; background:#547af5; }
        .zap-feature-file { display:flex; align-items:center; gap:9px; padding:9px 0; border-bottom:1px solid #e8ebf1; }
        .zap-feature-file-icon { display:grid; place-items:center; width:29px; height:32px; border-radius:5px; background:#fcece8; color:#a83c30; font-size:9px; font-weight:800; flex:none; }
        .zap-feature-file strong { font-size:10px; flex:1; }
        .zap-feature-file em { color:#3026c8; font-style:normal; font-size:12px; }
        @media(max-width:600px) { .zap-feature-card { min-height:390px; padding:24px 22px 0; } .zap-feature-stage { margin-right:-22px; } }
        @media(prefers-reduced-motion:reduce) { .zap-feature-card,.zap-feature-window { transition:none; } .zap-feature-card:hover { transform:none; } }

        @media(max-width:900px) { .zap-feature-grid { grid-template-columns:1fr; } }

        .zap-workflow {
          display: grid;
          grid-template-columns: .9fr 1.1fr;
          gap: 54px;
          align-items: center;
        }

        .zap-workflow-list {
          margin-top: 28px;
          display: grid;
          gap: 12px;
        }

        .zap-workflow-item {
          display: grid;
          grid-template-columns: 44px 1fr;
          gap: 14px;
          align-items: start;
          padding: 16px 0;
          border-bottom: 1px solid #d7dedc;
        }

        .zap-step {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: var(--zap-navy);
          color: #fff;
          font-size: 12px;
          font-weight: 850;
        }

        .zap-workflow-item strong { display: block; font-size: 16px; margin-bottom: 4px; }
        .zap-workflow-item span { color: var(--zap-muted); font-size: 13px; line-height: 1.55; }

        .zap-doc-stack {
          min-height: 480px;
          position: relative;
          display: grid;
          place-items: center;
        }

        .zap-doc-stack.zap-document-gallery {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          place-items: center;
          min-height: 480px;
          padding: 32px 12px;
          border-radius: 30px;
          background: #dce6ff;
          isolation: isolate;
          overflow: hidden;
        }
        .zap-document-gallery figure {
          grid-area: 1 / 1;
          position: relative;
          width: 49%;
          min-width: 0;
          margin: 0;
          z-index: 2;
          transform: translateX(var(--doc-x)) translateY(var(--doc-y)) rotate(var(--doc-angle));
          transition: transform .25s ease;
        }
        .zap-document-gallery figure:nth-of-type(1) { --doc-x: -46%; --doc-y: 9px; --doc-angle: -7deg; }
        .zap-document-gallery figure:nth-of-type(2) { --doc-x: 0%; --doc-y: -16px; --doc-angle: -1deg; z-index: 4; }
        .zap-document-gallery figure:nth-of-type(3) { --doc-x: 46%; --doc-y: 9px; --doc-angle: 7deg; z-index: 3; }
        .zap-document-gallery figure:hover { transform: translateX(var(--doc-x)) translateY(calc(var(--doc-y) - 10px)) rotate(var(--doc-angle)) scale(1.035); z-index: 5; }
        .zap-document-gallery figure img {
          display: block;
          width: 100%;
          aspect-ratio: 8.5 / 11;
          object-fit: contain;
          background: #fff;
          border: 1px solid #d9e0e4;
          border-radius: 5px;
          box-shadow: 0 16px 32px rgba(26,48,63,.21);
        }
        @media (max-width: 520px) {
          .zap-doc-stack.zap-document-gallery { padding: 24px 8px; min-height: 290px; }
          .zap-document-gallery figure { width: 49%; }
        }
        @media (prefers-reduced-motion: reduce) { .zap-document-gallery figure { transition: none; } }

        .zap-note-preview {
          position: relative;
          z-index: 2;
          display: block;
          width: min(390px, 88%);
          height: auto;
          border: 1px solid #d9e0e4;
          border-radius: 6px;
          background: #fff;
          box-shadow: 0 24px 55px rgba(26,48,63,.18);
          transform: rotate(-2deg);
        }

        .zap-dark-grid {
          display: grid;
          grid-template-columns: 1.05fr .95fr;
          gap: 60px;
          align-items: center;
        }

        .zap-dark-list {
          margin-top: 30px;
          display: grid;
          gap: 12px;
        }

        .zap-dark-item {
          display: grid;
          grid-template-columns: 32px 1fr;
          gap: 12px;
          align-items: start;
          color: #d5e0e7;
          font-size: 14px;
          line-height: 1.6;
        }

        .zap-dark-check {
          width: 25px;
          height: 25px;
          border-radius: 8px;
          display: grid;
          place-items: center;
          background: rgba(147,180,255,.16);
          color: #a9c2ff;
          font-weight: 900;
        }

        .zap-library-panel {
          min-width: 0;
          padding: clamp(20px, 3vw, 32px);
          border: 1px solid rgba(158, 178, 255, .26);
          border-radius: 20px;
          background: rgba(255,255,255,.045);
          box-shadow: 0 22px 55px rgba(0,0,0,.12);
        }
        .zap-library-heading { color: #fff; font-size: 15px; font-weight: 750; margin-bottom: 20px; }
        .zap-library-pills { display: flex; flex-wrap: wrap; gap: 9px; list-style: none; padding: 0; margin: 0; }
        .zap-library-pills li { border: 1px solid rgba(166,185,255,.3); background: rgba(255,255,255,.045); color: #f1f4ff; border-radius: 999px; padding: 9px 13px; font-size: 13px; font-weight: 550; line-height: 1.4; max-width: 100%; transition: background .2s, border-color .2s; }
        .zap-library-pills li:hover { background: rgba(63,109,246,.18); border-color: #7799ff; }
        .zap-library-note { margin: 20px 0 0; color: #b7c5df; font-size: 12px; line-height: 1.6; }

        .zap-output-panel {
          background: #f9fbfc;
          border-radius: 24px;
          padding: 22px;
          color: var(--zap-ink);
          box-shadow: 0 28px 70px rgba(0,0,0,.22);
        }

        .zap-output-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 15px;
          border-bottom: 1px solid #e2e7ea;
          font-size: 13px;
          font-weight: 800;
        }

        .zap-output-status {
          padding: 5px 8px;
          background: #e8edff;
          color: #3026c8;
          border-radius: 999px;
          font-size: 9px;
        }

        .zap-output-file {
          display: grid;
          grid-template-columns: 36px 1fr auto;
          gap: 11px;
          align-items: center;
          padding: 14px 0;
          border-bottom: 1px solid #e7ebee;
        }

        .zap-file-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          background: #e9efff;
          color: #3158c9;
          display: grid;
          place-items: center;
          font-size: 10px;
          font-weight: 850;
        }

        .zap-file-name { font-size: 11px; font-weight: 750; }
        .zap-file-meta { margin-top: 3px; font-size: 9px; color: #86949e; }
        .zap-file-action { color: var(--zap-blue); font-size: 9px; font-weight: 800; }

        .zap-final {
          padding: 84px 28px;
          background: #fff;
        }

        .zap-final-box {
          max-width: 1220px;
          margin: 0 auto;
          padding: 62px;
          border-radius: 30px;
          color: #fff;
          background:
            radial-gradient(circle at 86% 20%, rgba(102,149,255,.55), transparent 27%),
            var(--zap-navy);
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 30px;
          align-items: center;
        }

        .zap-final h2 {
          margin: 0;
          max-width: 760px;
          font-size: clamp(38px, 4.7vw, 64px);
          line-height: 1;
          letter-spacing: -.055em;
        }

        .zap-final p { margin: 15px 0 0; color: #bfccd5; font-size: 15px; }

        .zap-footer-legal { display: flex; gap: 14px; flex-wrap: wrap; }
        .zap-footer-legal a { color: var(--zap-ink); text-decoration: none; }
        .zap-footer-legal a:hover { text-decoration: underline; }
        .zap-footer-legal a:focus-visible { outline: 2px solid var(--zap-blue); outline-offset: 4px; }
        .zap-footer {
          background: #fff;
          padding: 0 28px 38px;
        }

        .zap-footer-inner {
          max-width: 1220px;
          margin: 0 auto;
          padding-top: 28px;
          border-top: 1px solid var(--zap-line);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          color: #7b8993;
          font-size: 12px;
        }

        @media (max-width: 980px) {

          .zap-hero-inner, .zap-section-head, .zap-workflow, .zap-dark-grid { grid-template-columns: 1fr; }
          .zap-product-stage { margin-top: 12px; }
          .zap-window { transform: none; }
          .zap-hero-photo-card { min-height: 440px; }
          .zap-hero-photo { height: 440px; object-fit: contain; }
          .zap-real-app-caption { align-items: flex-start; flex-direction: column; gap: 5px; }
          .zap-proof-box { grid-template-columns: 1fr 1fr; }
          .zap-proof-cell { border-top: 1px solid var(--zap-line); }
          .zap-proof-cell:nth-child(odd) { border-left: 0; }
          .zap-proof-cell:nth-child(-n+2) { border-top: 0; }
          .zap-cards { grid-template-columns: 1fr; }
          .zap-section-lead { margin-left: 0; }
          .zap-final-box { grid-template-columns: 1fr; padding: 46px 34px; }
          .zap-final-box .zap-btn { justify-self: start; }
        }

        @media (max-width: 680px) {

          .zap-hero { padding: 54px 18px 48px; }
          .zap-hero h1 { font-size: clamp(46px, 15vw, 67px); }
          .zap-hero-copy { font-size: 17px; }
          .zap-hero-photo-card { min-height: 360px; border-radius: 20px; }
          .zap-hero-photo { height: 360px; object-fit: contain; }
          .zap-photo-overlay { left: 12px; right: 12px; bottom: 12px; padding: 14px; }
          .zap-photo-badge { display: none; }
          .zap-real-app { border-radius: 16px; margin-bottom: 28px; }
          .zap-demo { grid-template-columns: 1fr; min-height: 0; }
          .zap-demo-side { display: none; }
          .zap-demo-main { padding: 17px; }
          .zap-demo-grid { grid-template-columns: 1fr; }
          .zap-proof { padding: 10px 18px 56px; }
          .zap-proof-box { grid-template-columns: 1fr; }
          .zap-proof-cell { border-left: 0; border-top: 1px solid var(--zap-line) !important; }
          .zap-proof-cell:first-child { border-top: 0 !important; }
          .zap-section { padding: 72px 18px; }
          .zap-doc-stack { min-height: 400px; }
          .zap-final { padding: 60px 18px; }
          .zap-final-box { padding: 38px 24px; border-radius: 24px; }
          .zap-footer { padding: 0 18px 30px; }
          .zap-footer-inner { align-items: flex-start; flex-direction: column; }
        }

        /* Document previews in the hero and dashboard previews in the workflow. */
        .zap-landing .zap-product-stage .zap-hero-doc-gallery {
          position: relative;
          z-index: 2;
          min-height: 0;
          padding: 48px 14px;
        }
        .zap-hero-doc-gallery figure { width: 45%; }
        .zap-landing .zap-doc-stack.zap-workflow-dashboard {
          display: block;
          min-width: 0;
          min-height: 0;
          padding: clamp(18px, 3vw, 36px);
          border-radius: 30px;
          background: #dce6ff;
          overflow: hidden;
        }
        .zap-landing .zap-screen-pair {
          position: relative; z-index: 2; display: flex;
          flex-direction: column; align-items: flex-start;
          width: 100%; gap: 0; padding: 0;
        }
        .zap-landing .zap-screen-panel {
          width: 83%; min-width: 0; margin: 0; overflow: hidden;
          border: 1px solid #dbe2e8; border-radius: 15px;
          background: #fff; box-shadow: 0 18px 40px rgba(11,29,44,.12);
        }
        .zap-landing .zap-screen-panel:nth-child(2) {
          align-self: flex-end; margin-top: -18px; z-index: 3;
        }
        .zap-landing .zap-screen-toolbar {
          display: flex; align-items: center; gap: 4px;
          padding: 9px; background: #f4f5f8; border-bottom: 1px solid #e4e8ef;
        }
        .zap-landing .zap-screen-toolbar i {
          width: 6px; height: 6px; border-radius: 50%; background: #c4ccd8; flex-shrink: 0;
        }
        .zap-landing .zap-screen-toolbar span {
          font-size: 10px; color: #65738a; margin-left: 5px;
        }
        .zap-landing .zap-screen-panel img {
          display: block; width: 100%; aspect-ratio: 1200 / 630;
          object-fit: contain; object-position: top; background: #f6f8fb;
        }
        .zap-landing .zap-screen-panel figcaption {
          padding: 10px 12px; font-size: 12px; font-weight: 700; color: #101031;
        }
        @media (max-width: 600px) {
          .zap-landing .zap-product-stage .zap-hero-doc-gallery { padding: 28px 10px; }
          .zap-landing .zap-screen-panel { width: 94%; }
          .zap-landing .zap-screen-panel:nth-child(2) { margin-top: 12px; }
        }

        /* Connected four-step platform workflow */
        .zap-process { padding: 24px 0 8px; }
        .zap-process-intro { max-width: 660px; margin-bottom: 42px; }
        .zap-process-intro h3 { margin: 0 0 12px; font-size: clamp(28px, 3.2vw, 42px); letter-spacing: -.045em; line-height: 1.12; }
        .zap-process-intro p { margin: 0; color: var(--zap-muted); font-size: 16px; line-height: 1.65; }
        .zap-process-track { position: relative; display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 28px; padding: 0; margin: 0; list-style: none; }
        .zap-process-track::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: #d5dfea; }
        .zap-process-track::after { content: ""; position: absolute; top: 0; left: 0; right: 24%; height: 2px; background: var(--zap-blue); box-shadow: 0 0 9px rgba(63,109,246,.35); animation: zapProcessReveal 1.4s ease-out both; transform-origin: left; }
        @keyframes zapProcessReveal { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .zap-process-step { position: relative; padding-top: 26px; min-width: 0; }
        .zap-process-step::before { content: ""; position: absolute; top: -4px; left: 0; width: 10px; height: 10px; border-radius: 50%; background: var(--zap-blue); box-shadow: 0 0 0 4px #e1e9ff; z-index: 1; }
        .zap-process-step:last-child::before { background: #302dfb; box-shadow: 0 0 0 4px #dfe6ff; }
        .zap-process-icon { width: 46px; height: 46px; border: 1px solid #c5d4ff; background: #edf2ff; color: var(--zap-blue); border-radius: 12px; display: grid; place-items: center; margin-bottom: 18px; transition: transform .2s ease, box-shadow .2s ease; }
        .zap-process-icon svg { width: 24px; height: 24px; }
        .zap-process-step:last-child .zap-process-icon { background: #e8edff; border-color: #c4ceff; color: #3026c8; }
        .zap-process-step:hover .zap-process-icon { transform: translateY(-3px); box-shadow: 0 8px 18px rgba(63,109,246,.12); }
        .zap-process-number { color: var(--zap-blue); font-size: 12px; font-weight: 800; letter-spacing: .08em; }
        .zap-process-step h4 { margin: 9px 0 9px; font-size: 19px; line-height: 1.25; letter-spacing: -.025em; color: var(--zap-ink); }
        .zap-process-step p { margin: 0; color: var(--zap-muted); font-size: 14px; line-height: 1.65; }
        @media (max-width: 800px) { .zap-process-track { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 30px 24px; } .zap-process-track::before, .zap-process-track::after { display: none; } .zap-process-step { border-top: 2px solid #c5d4ff; } }
        @media (max-width: 480px) { .zap-process-track { grid-template-columns: 1fr; gap: 24px; } .zap-process-step { padding-top: 18px; } }
        @media (prefers-reduced-motion: reduce) { .zap-process-track::after { animation: none; } .zap-process-icon { transition: none; } }
        /* Smart Prelim Import — public, illustrative AI extraction showcase. */
        .zd-ai-feature {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background:
            radial-gradient(ellipse at 88% 16%, rgba(210,225,255,.72), transparent 46%),
            radial-gradient(ellipse at 10% 100%, rgba(233,226,255,.48), transparent 44%),
            #f7f9ff;
          padding-block: clamp(64px, 7vw, 106px);
          scroll-margin-top: 110px;
        }
        .zd-ai-feature .zd-ai-grid {
          display: grid;
          grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr);
          gap: clamp(32px, 5vw, 78px);
          align-items: center;
        }
        .zd-ai-copy { min-width: 0; }
        .zd-ai-feature .zd-ai-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          color: #3730a3;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .10em;
          text-transform: uppercase;
          margin-bottom: 22px;
        }
        .zd-ai-icon-box {
          display: inline-grid;
          place-items: center;
          width: 48px;
          height: 48px;
          flex: 0 0 48px;
          background: #fff;
          border: 1px solid #e0e4ff;
          border-radius: 15px;
          box-shadow: 0 8px 24px rgba(68,56,180,.10);
        }
        .zd-ai-sparkle {
          display: inline-block;
          position: relative;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
        }
        .zd-ai-sparkle::before,
        .zd-ai-sparkle::after {
          position: absolute;
          content: "";
          clip-path: polygon(50% 0%, 65% 35%, 100% 50%, 65% 65%, 50% 100%, 35% 65%, 0% 50%, 35% 35%);
          background: linear-gradient(145deg, #30b5f4 5%, #3959f8 44%, #9248f9 78%, #e879f9);
        }
        .zd-ai-sparkle::before { width: 23px; height: 23px; left: 0; bottom: 0; }
        .zd-ai-sparkle::after { width: 12px; height: 12px; top: 0; right: 0; }
        .zd-ai-feature .zd-ai-heading {
          font-size: clamp(36px, 4vw, 56px);
          line-height: 1.08;
          letter-spacing: -.045em;
          margin: 0 0 22px;
          color: #0c123b;
        }
        .zd-ai-heading span {
          display: block;
          color: #3d37c5;
          margin-top: 7px;
        }
        .zd-ai-feature .zd-ai-lead {
          color: #515e76;
          font-size: 16px;
          line-height: 1.75;
          margin: 0 0 25px;
          max-width: 535px;
        }
        .zd-ai-feature .zd-ai-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          min-height: 52px;
          padding: 14px 25px;
          border-radius: 999px;
          background: #302dfb;
          color: #fff;
          font-size: 15px;
          font-weight: 750;
          text-decoration: none;
          box-shadow: 0 10px 24px rgba(48,45,251,.20);
          transition: background .18s ease, transform .18s ease;
        }
        .zd-ai-feature .zd-ai-button:hover { background: #2421d5; transform: translateY(-2px); }
        .zd-ai-feature .zd-ai-button:focus-visible {
          outline: 3px solid #625cfe; outline-offset: 4px;
        }
        .zd-ai-feature .zd-ai-availability {
          margin: 19px 0 0;
          font-size: 13px;
          line-height: 1.6;
          color: #596780;
        }
        .zd-ai-preview {
          min-width: 0;
          position: relative;
          margin: 0;
          padding: clamp(20px, 3vw, 36px);
          border: 1px solid #d9e2fb;
          border-radius: 28px;
          background:
            radial-gradient(circle at 92% 4%, rgba(255,255,255,.85), transparent 44%),
            linear-gradient(140deg, #e3edff, #e7e5ff 63%, #f0eaff);
          box-shadow: 0 24px 56px rgba(50,67,135,.12);
        }
        .zd-ai-preview-header {
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        .zd-ai-preview-header strong { color: #141c40; font-size: 15px; font-weight: 750; }
        .zd-ai-preview-header span {
          font-size: 11px;
          font-weight: 650;
          color: #525e79;
        }
        .zd-ai-file, .zd-ai-results {
          background: #fff;
          border: 1px solid #dce3f0;
          border-radius: 16px;
          box-shadow: 0 12px 24px rgba(37,48,103,.08);
        }
        .zd-ai-file {
          padding: 14px 17px;
          display: flex;
          align-items: center;
          gap: 15px;
        }
        .zd-ai-file-icon {
          width: 48px;
          height: 58px;
          flex: 0 0 48px;
          display: grid;
          place-items: end center;
          position: relative;
          border: 1px solid #d8e1ff;
          border-radius: 8px;
          background: linear-gradient(180deg, #f6f8ff, #e8eeff);
          padding: 9px 0;
          color: #4338ca;
          font-size: 11px;
          font-weight: 850;
        }
        .zd-ai-file-icon::before {
          content: "";
          position: absolute;
          top: 12px; left: 12px; right: 12px;
          height: 3px;
          border-radius: 2px;
          background: #9aa9dd;
          box-shadow: 0 7px 0 #c0c9e8, 0 14px 0 #c0c9e8;
        }
        .zd-ai-file-copy { min-width: 0; }
        .zd-ai-file-copy strong, .zd-ai-file-copy small { display: block; overflow-wrap: anywhere; }
        .zd-ai-file-copy strong { color: #17213d; font-size: 14px; line-height: 1.4; }
        .zd-ai-file-copy small { color: #68748a; font-size: 12px; margin-top: 5px; }
        .zd-ai-connector {
          min-height: 66px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .zd-ai-connector::before {
          content: "";
          position: absolute;
          width: 2px;
          height: 100%;
          left: 50%;
          background: #aaa9e9;
        }
        .zd-ai-connector-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          z-index: 1;
          padding: 8px 14px;
          border-radius: 999px;
          background: #fff;
          border: 1px solid #d9ddfb;
          font-size: 12px;
          font-weight: 750;
          color: #3933a6;
          box-shadow: 0 4px 12px rgba(58,55,163,.09);
        }
        .zd-ai-connector-label .zd-ai-sparkle { width: 20px; height: 20px; flex-basis: 20px; }
        .zd-ai-connector-label .zd-ai-sparkle::before { width: 16px; height: 16px; }
        .zd-ai-connector-label .zd-ai-sparkle::after { width: 8px; height: 8px; }
        .zd-ai-results { padding: 18px; }
        .zd-ai-results-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 14px;
        }
        .zd-ai-results-heading strong { color: #17213d; font-weight: 750; font-size: 14px; }
        .zd-ai-review-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f0edff;
          color: #5146a5;
          border-radius: 999px;
          padding: 5px 9px;
          font-size: 10px;
          font-weight: 750;
        }
        .zd-ai-review-status::before {
          content: "";
          width: 6px;
          height: 6px;
          background: #7761d9;
          border-radius: 50%;
        }
        .zd-ai-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          margin: 0;
          gap: 9px;
        }
        .zd-ai-field {
          min-width: 0;
          border: 1px solid #e1e7f2;
          background: #f8faff;
          border-radius: 9px;
          padding: 10px 11px;
        }
        .zd-ai-field dt { font-size: 10px; color: #66738a; font-weight: 650; margin-bottom: 5px; }
        .zd-ai-field dd {
          margin: 0;
          overflow-wrap: anywhere;
          font-size: 12px;
          font-weight: 700;
          color: #17213d;
          line-height: 1.4;
        }
        .zd-ai-feature .zd-ai-review-note {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          color: #47546f;
          font-size: 11px;
          line-height: 1.6;
          margin: 14px 0 0;
        }
        .zd-ai-review-note::before {
          content: "i";
          display: inline-grid;
          place-items: center;
          flex: 0 0 16px;
          height: 16px;
          border: 1px solid #939ed2;
          color: #4f56a5;
          border-radius: 50%;
          font-size: 11px;
          font-weight: 800;
        }
        @media (max-width: 870px) {
          .zd-ai-feature .zd-ai-grid { grid-template-columns: minmax(0, 1fr); gap: 34px; }
          .zd-ai-feature .zd-ai-heading { max-width: 680px; }
          .zd-ai-preview { width: 100%; max-width: 680px; }
        }
        @media (max-width: 460px) {
          .zd-ai-feature .zd-ai-heading { font-size: clamp(30px, 8.4vw, 38px); }
          .zd-ai-feature .zd-ai-button { width: 100%; padding-inline: 16px; gap: 10px; font-size: 14px; }
          .zd-ai-preview { padding: 14px; border-radius: 20px; }
          .zd-ai-results { padding: 12px; }
          .zd-ai-file { padding: 12px; gap: 10px; }
          .zd-ai-field { padding: 8px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .zd-ai-feature .zd-ai-button { transition: none; }
          .zd-ai-feature .zd-ai-button:hover { transform: none; }
        }
      `}</style>

      <Header onLaunch={onLaunch} onPricing={onPricing} onDemo={onDemo} />

      <section className="zap-hero">
        <div className="zap-hero-inner">
          <div>
            <div className="zap-kicker"><span className="zap-kicker-dot" /> Loan document automation</div>
            <h1>Automated loan documents <span>for private lenders.</span></h1>
            <p className="zap-hero-copy">
              Generate professional, state-specific loan document drafts from one loan record. Import prelim information with AI and explore affordable document pricing.
            </p>
            <div className="zap-hero-actions">
              <button className="zap-btn zap-btn-primary" onClick={onLaunch}>Start generating</button>
              <button className="zap-btn zap-btn-ghost" onClick={() => scrollTo("platform")}>See how it works</button>
            </div>
            <div className="zap-hero-note">
              <span className="zap-check">Florida, California &amp; Tennessee</span>
              <span className="zap-check">Texas &amp; Georgia</span>
              <span className="zap-check">Reusable loan records</span>
              <span className="zap-check">AI prelim extraction</span>
            </div>
          </div>

          <div className="zap-product-stage" aria-label="Examples of ZapDocs loan documents">
            <div className="zap-product-glow" />
            <div className="zap-doc-stack zap-document-gallery zap-hero-doc-gallery">
                {[
                  [notePreview, "Secured Note"],
                  [mortgagePreview, "Florida Mortgage"],
                  [deedPreview, "California Deed of Trust"],
                ].map(([src, label]) => (
                  <figure key={label}>
                    <img src={src} alt={`Example ${label}`} loading="eager" />
                  </figure>
                ))}
              </div>
          </div>
        </div>
      </section>

      <ZapImpactStats />

      <section className="zap-section zap-section-soft" id="platform">
        <div className="zap-section-inner">
          <div className="zap-section-head">
            <div>
              <div className="zap-eyebrow">The ZapDocs platform</div>
              <h2>Less retyping. Fewer document mistakes.</h2>
            </div>
            <p className="zap-section-lead">
              Centralize the deal data your documents depend on, then generate the right package from the same source of truth whenever the loan changes.
            </p>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 320px),1fr))',gap:'40px',alignItems:'center',marginBottom:'48px'}}>
            <ZapAnimatedOverview />
            <div><div className="zap-eyebrow">Built for private lending teams</div><h2>Keep every deal, party, and document connected.</h2><p className="zap-section-lead" style={{margin:'20px 0 0'}}>Manage saved loans, review recorded loan terms and generate closing packages from a single workspace.</p></div>
          </div>

          <div className="zap-process" aria-label="How ZapDocs works">
            <div className="zap-process-intro">
              <div className="zap-eyebrow">How it works</div>
              <h3>One deal. Four simple steps.</h3>
              <p>Enter the information once and prepare your documents from a single loan record.</p>
            </div>
            <ol className="zap-process-track">
              <li className="zap-process-step">
                <div className="zap-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20H4V4h12v5M10 14l8-8 3 3-8 8-4 1z"/></svg></div>
                <span className="zap-process-number">01</span>
                <h4>Enter the deal</h4>
                <p>Add borrower and lender details, property information, loan terms and payment schedules.</p>
              </li>
              <li className="zap-process-step">
                <div className="zap-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v17M5 21h14M4 7h16M6 7l-4 8h8L6 7zm12 0-4 8h8l-4-8z"/></svg></div>
                <span className="zap-process-number">02</span>
                <h4>Match the state</h4>
                <p>Select Florida, California, Tennessee, Texas or Georgia to prepare a state-specific document package.</p>
              </li>
              <li className="zap-process-step">
                <div className="zap-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v14h12M10 8h7M10 12h7M10 15h4"/></svg></div>
                <span className="zap-process-number">03</span>
                <h4>Generate documents</h4>
                <p>Build the closing package or available individual lender documents from your saved loan data.</p>
              </li>
              <li className="zap-process-step">
                <div className="zap-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg></div>
                <span className="zap-process-number">04</span>
                <h4>Download and review</h4>
                <p>Download your files, review them with your closing team and prepare for closing.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="zap-section" id="workflow">
        <div className="zap-section-inner zap-workflow">
          <div>
            <div className="zap-eyebrow">Simple workflow</div>
            <h2>From loan terms to closing docs without the document scramble.</h2>
            <div className="zap-workflow-list">
              <div className="zap-workflow-item">
                <div className="zap-step">1</div>
                <div><strong>Create the loan record</strong><span>Name the file, select the state and keep the transaction organized from the beginning.</span></div>
              </div>
              <div className="zap-workflow-item">
                <div className="zap-step">2</div>
                <div><strong>Complete the deal fields</strong><span>Add terms, parties, property data, disclosures and the payment schedule in one structured workspace.</span></div>
              </div>
              <div className="zap-workflow-item">
                <div className="zap-step">3</div>
                <div><strong>Generate the documents</strong><span>Save the latest loan data and create the output package that matches the file.</span></div>
              </div>
            </div>
          </div>

          <div className="zap-doc-stack zap-workflow-dashboard" aria-label="ZapDocs dashboard and loan information previews">
            <div className="zap-screen-pair">
              {[
                [loanScreen, "Dashboard", "Loan portfolio overview"],
                [loanScreen2, "Loan information", "Loan details and document preparation"],
              ].map(([src, label, alt]) => (
                <figure className="zap-screen-panel" key={label}>
                  <div className="zap-screen-toolbar">
                    <i /><i /><i /><span>{label}</span>
                  </div>
                  <img src={src} alt={alt} loading="lazy" />
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="zap-section zap-section-dark" id="outputs">
          <div className="zap-section-inner zap-dark-grid">
            <div>
              <div className="zap-eyebrow">Document library</div>
              <h2>One loan record. A complete closing package.</h2>
              <p className="zap-section-lead" style={{ marginLeft: 0, marginTop: 22 }}>Prepare state-specific private lending documents from the same transaction data, without starting from scratch for every agreement.</p>
              <div className="zap-dark-list">
                <div className="zap-dark-item"><span className="zap-dark-check">✓</span><span>Florida, California and Tennessee closing packages.</span></div>
                <div className="zap-dark-item"><span className="zap-dark-check">✓</span><span>Texas deed-of-trust and Georgia security-deed document packages.</span></div>
                <div className="zap-dark-item"><span className="zap-dark-check">✓</span><span>Separate servicing agreements and lender disclosures where applicable.</span></div>
              </div>
            </div>
            <div style={{display:"grid",gap:18,minWidth:0}}>
              <ZapStateDocumentMap />
              <nav aria-label="State loan document guides" style={{display:"flex",gap:"10px 16px",flexWrap:"wrap"}}>
                {STATE_GUIDES.map(([href,label]) => <a key={href} href={href} style={{color:"#d9e5ff",textDecoration:"underline"}}>{label}</a>)}
              </nav>
            <div className="zap-library-panel">
              <div className="zap-library-heading">Closing &amp; lender documents</div>
              <ul className="zap-library-pills" aria-label="Document types">
                {[
                  "Promissory Notes", "Deeds of Trust", "Mortgages",
                  "Agreements to Procure Lender", "Security Agreements",
                  "Guaranties", "Oral Disclosures", "Servicing Agreements",
                  "Lender Disclosures", "Key Provisions Summaries",
                  "Arbitration Agreements", "Compliance Agreements",
                  "Default Rate Addenda"
                ].map(name => <li key={name}>{name}</li>)}
              </ul>
              <p className="zap-library-note">Document availability varies by state and package. Some agreements and addenda may be included within the combined closing document rather than as separate files.</p>
            </div>
            </div>
          </div>
        </section>


      <section className="zap-section zap-section-soft zd-ai-feature" id="ai-prelim" aria-labelledby="zd-ai-title">
        <div className="zap-section-inner zd-ai-grid">
          <div className="zd-ai-copy">
            <div className="zd-ai-eyebrow">
              <span className="zd-ai-icon-box" aria-hidden="true"><span className="zd-ai-sparkle" /></span>
              Smart Prelim Import
            </div>
            <h2 className="zd-ai-heading" id="zd-ai-title">
              Upload a preliminary title report. <span>Start with AI-extracted property details.</span>
            </h2>
            <p className="zd-ai-lead">
              Review suggested address, APN, county and title order details from a supported PDF, then import selected fields into a loan draft. Confirm the information against the source report before generating documents.
            </p>
            <a className="zd-ai-button" href="/ai-preliminary-title-report-extraction">
              Explore AI prelim extraction <span aria-hidden="true">→</span>
            </a>
            <p className="zd-ai-availability">Available for supported California, Florida and Tennessee loan drafts when enabled.</p>
          </div>
          <figure className="zd-ai-preview">
            <figcaption className="zd-ai-preview-header">
              <strong>Smart Prelim Import</strong>
              <span>Illustrative preview</span>
            </figcaption>
            <div className="zd-ai-file">
              <span className="zd-ai-file-icon" aria-hidden="true">PDF</span>
              <div className="zd-ai-file-copy">
                <strong>Preliminary title report</strong>
                <small>sample-prelim.pdf</small>
              </div>
            </div>
            <div className="zd-ai-connector">
              <span className="zd-ai-connector-label"><span className="zd-ai-sparkle" aria-hidden="true" />AI extraction</span>
            </div>
            <div className="zd-ai-results">
              <div className="zd-ai-results-heading">
                <strong>Suggested property details</strong>
                <span className="zd-ai-review-status">Needs review</span>
              </div>
              <dl className="zd-ai-fields">
                {[
                  ["Property address", "100 Example Avenue"],
                  ["County", "Orange"],
                  ["APN", "000-000-000"],
                  ["Title order", "SAMPLE-001"],
                ].map(([label, value]) => (
                  <div className="zd-ai-field" key={label}>
                    <dt>{label}</dt><dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="zd-ai-review-note">Confirm suggested values against the source report before importing.</p>
            </div>
          </figure>
        </div>
      </section>

      <ZapPricingComparison onPricing={onPricing} onDemo={onDemo} />

      <section className="zap-final">
        <div className="zap-final-box">
          <div>
            <h2>Stop rebuilding the same loan documents deal after deal.</h2>
            <p>Open ZapDocs and turn your loan data into a repeatable document workflow.</p>
          </div>
          <button className="zap-btn zap-btn-primary" onClick={onLaunch}>Open ZapDocs</button>
        </div>
      </section>


    </div>
  );
}

function ZapDocsAuth() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setErrorMessage("");
    try {
      if (!supabase) throw new Error("Supabase is not configured.");
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/app",
        });
        if (error) throw error;
        setMessage("If this email has an account, a password-reset link has been sent.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) setMessage("Check your email for the confirmation link, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setErrorMessage(err.message || "Authentication failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f8fc", padding: 24, fontFamily: "Inter, system-ui, sans-serif" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 410, background: "white", borderRadius: 18, padding: 32, boxShadow: "0 20px 65px rgba(8,13,54,.10)" }}>
        <h1 style={{ margin: "0 0 8px" }}><ZapDocsLogo width={190} height={56} /></h1>
        <p style={{ color: "#59627a", margin: "0 0 28px" }}>{mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in to your private loan workspace"}</p>
        <label htmlFor="zd-email" style={{ display: "block", marginBottom: 7 }}>Email</label>
        <input id="zd-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} style={{ width: "100%", padding: 12, boxSizing: "border-box", marginBottom: 17, border: "1px solid #cdd4e1", borderRadius: 9 }} />
        {mode !== "reset" && <>
          <label htmlFor="zd-password" style={{ display: "block", marginBottom: 7 }}>Password</label>
          <input id="zd-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} style={{ width: "100%", padding: 12, boxSizing: "border-box", marginBottom: 17, border: "1px solid #cdd4e1", borderRadius: 9 }} />
        </>}
        {errorMessage && <p role="alert" style={{ color: "#b42318" }}>{errorMessage}</p>}
        {message && <p role="status" style={{ color: "#176b50" }}>{message}</p>}
        <button type="submit" disabled={pending} style={{ width: "100%", padding: 14, background: "#302dfb", border: 0, borderRadius: 9, color: "#fff", fontWeight: 800, cursor: "pointer" }}>{pending ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
        <div style={{ display: "flex", gap: 14, marginTop: 20, flexWrap: "wrap" }}>
          <button type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setErrorMessage(""); setMessage(""); }} style={{ border: 0, background: "none", color: "#2455e8", cursor: "pointer" }}>{mode === "signup" ? "Already have an account? Sign in" : "Create an account"}</button>
          {mode !== "login" ? <button type="button" onClick={() => {setMode("login"); setMessage(""); setErrorMessage("");}} style={{ border: 0, background: "none", color: "#2455e8", cursor: "pointer" }}>Back to sign in</button> : <button type="button" onClick={() => {setMode("reset"); setMessage(""); setErrorMessage("");}} style={{ border: 0, background: "none", color: "#2455e8", cursor: "pointer" }}>Forgot password?</button>}
        </div>
      </form>
    </div>
  );
}

export default function Landing() {
  const getInitialScreen = () =>
    seoRoute() || legalRoute() || (window.location.pathname.replace(/\/$/, "") === "/demo" ? "demo" : null) || (window.location.pathname.replace(/\/$/, "") === "/pricing" ? "pricing" : null) || (window.location.pathname.startsWith("/app") || window.location.hash === "#app"
      ? "app" : "landing");
  const [screen, setScreen] = useState(getInitialScreen);
  useEffect(() => {
    const syncLocation = () => setScreen(getInitialScreen());
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
    };
  }, []);

  const openApp = () => {
    window.history.pushState({}, "", "/app");
    setScreen("app");
  };
  const openPricing = () => {
    window.history.pushState({}, "", "/pricing");
    setScreen("pricing");
    window.scrollTo(0, 0);
  };
  const openDemo = () => {
    window.history.pushState({}, "", "/demo");
    setScreen("demo");
    window.scrollTo(0, 0);
  };
  const goHome = () => {
    window.history.pushState({}, "", "/");
    setScreen("landing");
    window.scrollTo(0, 0);
  };

  const navigateLegal = (path) => {
    window.history.pushState({}, "", path);
    setScreen(getInitialScreen());
    window.scrollTo(0, 0);
  };
  const withFooter = page => <>{page}<Footer stateGuides={STATE_GUIDES} onLaunch={openApp} onLegal={navigateLegal} /></>;
  if (["/terms", "/privacy", "/accessibility"].includes(screen)) {
    return withFooter(<ZapDocsLegal path={screen} onNavigate={navigateLegal} />);
  }
  if (screen === "demo") return withFooter(<Demo onHome={goHome} onLaunch={openApp} onPricing={openPricing} />);
  if (screen === "pricing") return withFooter(<Pricing onHome={goHome} onLaunch={openApp} />);
  if (seoRoute() === screen) return <App />;
  if (screen !== "app") return withFooter(<ZapDocsLanding onLaunch={openApp} onPricing={openPricing} onDemo={openDemo} />);

  // The standalone marketing page can still be used as an entry point.
  // Hand off all workspace access to the current App, including authentication,
  // billing entitlements, and the five-state loan editor. Never mount the
  // legacy FL/CA LoanWorkspace above.
  return <App />;
}
