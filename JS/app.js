// --- BACKEND API SIMULATION (AltCredit Engine) ---
class AltCreditEngine {
    constructor() {
        this.weights = { income: 180, expense: 150, bills: 120, savings: 90, risk: 60 };
        this.baseScore = 300;
    }

    analyze(transactions) {
        let metrics = { totalIn: 0, totalOut: 0, savingsOut: 0, lateFees: 0, riskFlags: 0, incomeTxCount: 0 };
        
        transactions.forEach(tx => {
            const desc = tx.desc.toLowerCase();
            if (tx.type === 'CREDIT') {
                metrics.totalIn += tx.amount;
                metrics.incomeTxCount++;
            } else {
                metrics.totalOut += Math.abs(tx.amount);
                if (desc.includes('fund') || desc.includes('deposit') || desc.includes('savings')) metrics.savingsOut += Math.abs(tx.amount);
                if (desc.includes('bounce') || desc.includes('late')) metrics.lateFees++;
                if (desc.includes('casino') || desc.includes('bet') || desc.includes('payday')) metrics.riskFlags++;
            }
        });

        // 1. Income Consistency (0-1)
        let incomeScore = Math.min(1, metrics.incomeTxCount / 3); 
        
        // 2. Expense Discipline (0-1)
        let expenseRatio = metrics.totalOut / (metrics.totalIn || 1);
        let expenseScore = expenseRatio < 0.6 ? 1 : Math.max(0, 1 - (expenseRatio - 0.6));

        // 3. Bill Regularity (0-1)
        let billScore = metrics.lateFees === 0 ? 1 : Math.max(0, 1 - (metrics.lateFees * 0.3));

        // 4. Savings Behavior (0-1)
        let savingsRatio = metrics.savingsOut / (metrics.totalIn || 1);
        let savingsScore = Math.min(1, savingsRatio / 0.15); // Target 15% savings

        // 5. Risk Anomalies (0-1)
        let riskScore = metrics.riskFlags === 0 ? 1 : Math.max(0, 1 - (metrics.riskFlags * 0.5));

        // Calculate Final Score
        const finalScore = Math.round(
            this.baseScore +
            (incomeScore * this.weights.income) +
            (expenseScore * this.weights.expense) +
            (billScore * this.weights.bills) +
            (savingsScore * this.weights.savings) +
            (riskScore * this.weights.risk)
        );

        const factors = { income: incomeScore, expense: expenseScore, bills: billScore, savings: savingsScore, risk: riskScore };
        return { score: finalScore, factors, insights: this.generateInsights(factors) };
    }

    generateInsights(factors) {
        let insights = [];
        if (factors.income > 0.8) insights.push("Steady income detected, indicating high financial stability.");
        else insights.push("Income appears irregular; gig-work patterns detected. Consider smoothing cashflows.");
        
        if (factors.expense > 0.8) insights.push("Excellent expense discipline. Spending is well within income limits.");
        else insights.push("High spending relative to income limits score potential.");
        
        if (factors.savings > 0.5) insights.push("Positive savings/investment behavior detected, boosting score.");
        if (factors.bills < 1) insights.push("Late fees or bounced transactions found. Ensure timely payments.");
        if (factors.risk < 1) insights.push("High-risk transactions (e.g., gambling/payday loans) detected. This significantly lowers trust.");
        
        return insights;
    }
}

// --- MOCK DATA ---
const mockDatasets = {
    disciplined: [
        { date: "2023-10-01", amount: 45000, type: "CREDIT", desc: "SALARY CREDITED" },
        { date: "2023-10-02", amount: -12000, type: "DEBIT", desc: "RENT PAYMENT" },
        { date: "2023-10-05", amount: -5000, type: "DEBIT", desc: "MUTUAL FUND SIP" },
        { date: "2023-10-10", amount: -1500, type: "DEBIT", desc: "ELECTRICITY BILL" },
        { date: "2023-10-15", amount: -6000, type: "DEBIT", desc: "GROCERIES" }
    ],
    risky: [
        { date: "2023-10-01", amount: 20000, type: "CREDIT", desc: "UPI TRANSFER IN" },
        { date: "2023-10-03", amount: -500, type: "DEBIT", desc: "LATE FEE CHARGE" },
        { date: "2023-10-04", amount: -8000, type: "DEBIT", desc: "CASINO ROYALE DEPOSIT" },
        { date: "2023-10-12", amount: 15000, type: "CREDIT", desc: "PAYDAY LOAN DISBURSE" },
        { date: "2023-10-14", amount: -26000, type: "DEBIT", desc: "LUXURY RETAIL" }
    ]
};

// --- FRONTEND LOGIC ---
document.addEventListener("DOMContentLoaded", () => {
    const engine = new AltCreditEngine();
    const select = document.getElementById("mock-data");
    const txList = document.getElementById("tx-list");
    const analyzeBtn = document.getElementById("analyze-btn");
    const consent = document.getElementById("consent");

    function renderTxPreview(dataKey) {
        txList.innerHTML = "";
        const data = mockDatasets[dataKey].slice(0, 3);
        data.forEach(tx => {
            const li = document.createElement("li");
            li.className = "tx-item";
            const colorClass = tx.type === 'CREDIT' ? 'tx-credit' : 'tx-debit';
            const sign = tx.type === 'CREDIT' ? '+' : '';
            li.innerHTML = `<span>${tx.date} - ${tx.desc}</span><strong class="${colorClass}">${sign}₹${Math.abs(tx.amount)}</strong>`;
            txList.appendChild(li);
        });
    }

    function updateDashboard(result) {
        // Update Gauge (Max offset 125.6, range 300-900)
        const gaugeFill = document.getElementById("gauge-fill");
        const numericScore = document.getElementById("numeric-score");
        const scoreLabel = document.getElementById("score-label");
        
        let percentage = (result.score - 300) / 600;
        let dashoffset = 125.6 - (125.6 * percentage);
        gaugeFill.style.strokeDashoffset = dashoffset;
        
        if(result.score >= 700) { gaugeFill.style.stroke = "var(--success)"; scoreLabel.textContent = "Excellent Trust"; scoreLabel.style.background = "#064e3b"; scoreLabel.style.color = "#34d399"; }
        else if(result.score >= 550) { gaugeFill.style.stroke = "var(--warning)"; scoreLabel.textContent = "Moderate Risk"; scoreLabel.style.background = "#78350f"; scoreLabel.style.color = "#fbbf24"; }
        else { gaugeFill.style.stroke = "var(--danger)"; scoreLabel.textContent = "High Risk"; scoreLabel.style.background = "#7f1d1d"; scoreLabel.style.color = "#f87171"; }
        
        // Animate Numbers
        let curr = 300;
        let interval = setInterval(() => {
            if(curr >= result.score) clearInterval(interval);
            numericScore.textContent = curr;
            curr += 15;
            if(curr > result.score) numericScore.textContent = result.score;
        }, 20);

        // Update Bars
        document.getElementById("bar-income").style.width = `${result.factors.income * 100}%`;
        document.getElementById("bar-expense").style.width = `${result.factors.expense * 100}%`;
        document.getElementById("bar-bills").style.width = `${result.factors.bills * 100}%`;
        document.getElementById("bar-savings").style.width = `${result.factors.savings * 100}%`;
        
        let riskBar = document.getElementById("bar-risk");
        riskBar.style.width = `${result.factors.risk * 100}%`;
        riskBar.style.backgroundColor = result.factors.risk < 1 ? "var(--danger)" : "var(--success)";

        // Update Insights
        const insightsList = document.getElementById("insights-list");
        insightsList.innerHTML = "";
        result.insights.forEach(insight => {
            const li = document.createElement("li");
            li.textContent = insight;
            insightsList.appendChild(li);
        });
    }

    select.addEventListener("change", (e) => renderTxPreview(e.target.value));
    
    analyzeBtn.addEventListener("click", () => {
        if (!consent.checked) {
            alert("User consent must be granted to proceed.");
            return;
        }
        const dataKey = select.value;
        const result = engine.analyze(mockDatasets[dataKey]);
        updateDashboard(result);
    });

    // Init
    renderTxPreview(select.value);
});