/* FOUNDRY-BUILT · Mortgage / Loan EMI Calculator — Foundry Tools
   Hand-written, zero dependencies. Monthly payment, total interest, full amortization
   schedule, CSV export. All math in the browser. */
(function () {
  "use strict";
  const { el, download } = RW;
  const app = document.getElementById("app");

  function field(label, control, hint) {
    return el("div.rw-field", null, el("label.rw-label", null, label), control,
      hint ? el("p.rw-note", null, hint) : "");
  }
  function input(id, val, ph) { return el("input", { id, type: "number", value: val, placeholder: ph || "", min: "0", step: "any" }); }
  function stat(v, l) { return el("div.rw-stat", null, el("b", null, v), el("span", null, l)); }
  const money = n => "$" + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  let schedule = [];

  function render() {
    app.replaceChildren(
      el("div.rw-card", null,
        el("div.rw-grid.cols-2", null,
          field("Loan amount", input("amount", 250000, "$")),
          field("Annual interest rate", input("rate", 5.5, "%"))),
        el("div.rw-grid.cols-2", null,
          field("Term", input("years", 30, "years")),
          field("Extra monthly payment", input("extra", 0, "$"), "Optional — paid on top each month")),
        el("div.rw-row", { style: { marginTop: ".4rem" } },
          el("button.rw-btn", { onclick: calc }, "Calculate"),
          el("button.rw-btn.ghost", { id: "csv", onclick: exportCsv, disabled: "" }, "Export schedule (CSV)"))),
      el("div", { id: "out", style: { marginTop: "1rem" } }));
    app.querySelectorAll("input").forEach(n => n.addEventListener("input", calc));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    calc();
  }

  function calc() {
    const P = +document.getElementById("amount").value || 0;
    const annual = +document.getElementById("rate").value || 0;
    const years = +document.getElementById("years").value || 0;
    const extra = +document.getElementById("extra").value || 0;
    const out = document.getElementById("out");
    if (!P || !years) { out.replaceChildren(el("p.rw-note", null, "Enter an amount and term.")); schedule = []; return; }

    const r = annual / 100 / 12;
    const n = Math.round(years * 12);
    const emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);

    // amortization with optional extra payments
    schedule = [];
    let bal = P, totalInterest = 0, months = 0;
    while (bal > 0.005 && months < n + 1200) {
      const interest = bal * r;
      let principal = emi - interest + extra;
      if (principal > bal) principal = bal;
      bal -= principal; totalInterest += interest; months++;
      schedule.push({ m: months, payment: principal + interest, principal, interest, balance: Math.max(0, bal) });
    }
    const totalPaid = P + totalInterest;
    document.getElementById("csv").disabled = false;

    const saved = extra > 0 ? (n - months) : 0;

    out.replaceChildren(el("div.rw-card", null,
      el("div.rw-stats", null,
        stat(money(emi), "Monthly payment"),
        stat(money(totalInterest), "Total interest"),
        stat(money(totalPaid), "Total paid"),
        stat(months + " mo", "Payoff time")),
      saved ? el("p.rw-ok", { style: { marginTop: ".8rem" } },
        `Extra payments save ${saved} month${saved === 1 ? "" : "s"} and ${money(n * emi - totalPaid)} vs. the base loan.`) : "",
      table()));
  }

  function table() {
    const wrap = el("div", { style: { marginTop: "1rem", maxHeight: "320px", overflow: "auto", border: "1px solid var(--rw-line)", borderRadius: "9px" } });
    const t = el("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: ".85rem" } });
    const head = el("tr", null, ...["#", "Payment", "Principal", "Interest", "Balance"].map(h =>
      el("th", { style: { textAlign: "right", padding: ".45rem .6rem", position: "sticky", top: "0", background: "var(--rw-paper)", borderBottom: "1px solid var(--rw-line)" } }, h)));
    t.append(head);
    schedule.forEach(row => {
      t.append(el("tr", null, ...[row.m, money(row.payment), money(row.principal), money(row.interest), money(row.balance)].map((c, i) =>
        el("td", { style: { textAlign: i === 0 ? "left" : "right", padding: ".35rem .6rem", borderBottom: "1px solid var(--rw-line)" } }, c + ""))));
    });
    wrap.append(t);
    return wrap;
  }

  function exportCsv() {
    if (!schedule.length) return;
    const rows = [["Month", "Payment", "Principal", "Interest", "Balance"]];
    schedule.forEach(r => rows.push([r.m, r.payment.toFixed(2), r.principal.toFixed(2), r.interest.toFixed(2), r.balance.toFixed(2)]));
    download(rows.map(r => r.join(",")).join("\n"), "amortization-schedule.csv", "text/csv");
  }

  render();
})();
