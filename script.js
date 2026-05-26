(function () {
  const form = document.querySelector("#loanForm");
  const formMessage = document.querySelector("#formMessage");
  const scheduleList = document.querySelector("#scheduleList");
  const copyButton = document.querySelector("#copyButton");
  const exportButton = document.querySelector("#exportButton");
  const downloadLink = document.querySelector("#downloadLink");
  const resetButton = document.querySelector("#resetButton");
  const printButton = document.querySelector("#printButton");
  const fixedCta = document.querySelector("#fixedCta");
  const toggleScheduleButton = document.querySelector("#toggleScheduleButton");
  const downPaymentHint = document.querySelector("#downPaymentHint");
  const adviceTitle = document.querySelector("#adviceTitle");
  const adviceText = document.querySelector("#adviceText");
  const repaymentName = document.querySelector("#repaymentName");

  const resultFields = {
    loanAmount: document.querySelector("#loanAmount"),
    loanAmountStat: document.querySelector("#loanAmountStat"),
    monthlyPayment: document.querySelector("#monthlyPayment"),
    totalInterest: document.querySelector("#totalInterest"),
    totalPayment: document.querySelector("#totalPayment"),
    downPayment: document.querySelector("#downPayment"),
    loanMonths: document.querySelector("#loanMonths"),
  };

  let currentResult = null;
  let currentSchedule = [];
  let scheduleExpanded = false;

  function applyInitialDefaults() {
    form.carPrice.value = "150000";
    form.annualRate.value = "4.35";
    form.querySelector('input[name="downPaymentRatio"][value="30"]').checked = true;
    form.querySelector('input[name="loanYears"][value="3"]').checked = true;
    form.querySelector('input[name="repaymentType"][value="equal_installment"]').checked = true;
  }

  function money(value) {
    return Number(value).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function moneyCompact(value) {
    const number = Number(value);

    if (number >= 10000) {
      return `${(number / 10000).toFixed(2)}万`;
    }

    return money(number);
  }

  function getCheckedValue(name) {
    return form.querySelector(`input[name="${name}"]:checked`)?.value;
  }

  function getFormData() {
    return {
      price: Number(form.carPrice.value),
      downPaymentRatio: Number(getCheckedValue("downPaymentRatio")),
      years: Number(getCheckedValue("loanYears")),
      annualRate: Number(form.annualRate.value),
      repaymentType: getCheckedValue("repaymentType"),
    };
  }

  function showMessage(text, type) {
    formMessage.textContent = text;
    formMessage.className = type ? `form-message ${type}` : "form-message";
  }

  function calculateEqualInstallment(principal, monthlyRate, months) {
    if (monthlyRate === 0) {
      const monthly = principal / months;
      return buildZeroInterestSchedule(principal, months, monthly);
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const monthly = (principal * monthlyRate * factor) / (factor - 1);
    let balance = principal;
    let totalInterest = 0;
    const schedule = [];

    for (let period = 1; period <= months; period += 1) {
      const interest = balance * monthlyRate;
      const principalPart = monthly - interest;
      balance -= principalPart;
      totalInterest += interest;
      schedule.push({
        period,
        interest,
        principal: principalPart,
        monthly,
        balance: Math.max(0, balance),
      });
    }

    return {
      monthlyPayment: monthly,
      totalInterest,
      totalPayment: principal + totalInterest,
      schedule,
    };
  }

  function calculateEqualPrincipal(principal, monthlyRate, months) {
    const principalPart = principal / months;
    let balance = principal;
    let totalInterest = 0;
    const schedule = [];

    for (let period = 1; period <= months; period += 1) {
      const interest = balance * monthlyRate;
      const monthly = principalPart + interest;
      balance -= principalPart;
      totalInterest += interest;
      schedule.push({
        period,
        interest,
        principal: principalPart,
        monthly,
        balance: Math.max(0, balance),
      });
    }

    return {
      monthlyPayment: (principal + totalInterest) / months,
      totalInterest,
      totalPayment: principal + totalInterest,
      schedule,
    };
  }

  function buildZeroInterestSchedule(principal, months, monthly) {
    let balance = principal;
    const schedule = [];

    for (let period = 1; period <= months; period += 1) {
      balance -= monthly;
      schedule.push({
        period,
        interest: 0,
        principal: monthly,
        monthly,
        balance: Math.max(0, balance),
      });
    }

    return {
      monthlyPayment: monthly,
      totalInterest: 0,
      totalPayment: principal,
      schedule,
    };
  }

  function validate(values) {
    if (!Number.isFinite(values.price) || values.price <= 0) {
      return "请输入有效的裸车价格";
    }

    if (!Number.isFinite(values.annualRate) || values.annualRate < 0) {
      return "请输入有效的贷款利率";
    }

    if (!Number.isFinite(values.years) || values.years <= 0) {
      return "请选择贷款年限";
    }

    return "";
  }

  function renderResults(values, result) {
    const downPayment = values.price * (values.downPaymentRatio / 100);
    const months = values.years * 12;

    resultFields.loanAmount.textContent = money(result.loanAmount);
    resultFields.loanAmountStat.textContent = money(result.loanAmount);
    resultFields.monthlyPayment.textContent = money(result.monthlyPayment);
    resultFields.totalInterest.textContent = money(result.totalInterest);
    resultFields.totalPayment.textContent = money(result.totalPayment);
    resultFields.downPayment.textContent = money(downPayment);
    resultFields.loanMonths.textContent = `${months}期`;
    repaymentName.textContent = values.repaymentType === "equal_principal" ? "等额本金" : "等额本息";

    if (values.downPaymentRatio < 30) {
      downPaymentHint.textContent = "建议首付30%更轻松";
      adviceTitle.textContent = "建议首付30%更轻松";
      adviceText.textContent = "提高首付可以明显降低月供，也能减少后续利息支出。";
    } else if (values.downPaymentRatio >= 50) {
      downPaymentHint.textContent = "首付充足，月供压力更小";
      adviceTitle.textContent = "首付充足，月供压力更小";
      adviceText.textContent = "当前贷款本金较低，适合追求稳定现金流的购车方案。";
    } else {
      downPaymentHint.textContent = "首付比例均衡，购车压力适中";
      adviceTitle.textContent = "首付比例均衡，购车压力适中";
      adviceText.textContent = "30%左右首付兼顾现金流和月供，是比较常见的车贷选择。";
    }
  }

  function renderSchedule(schedule) {
    const visibleRows = scheduleExpanded ? schedule : schedule.slice(0, 4);

    scheduleList.innerHTML = visibleRows
      .map(
        (row) => `
          <article class="timeline-item">
            <div class="period">
              <strong>第${row.period}期</strong>
              <span>${buildPeriodDate(row.period)}</span>
            </div>
            <div class="detail-grid">
              <div>
                <span>月供(元)</span>
                <strong>${money(row.monthly)}</strong>
              </div>
              <div>
                <span>本金(元)</span>
                <strong>${money(row.principal)}</strong>
              </div>
              <div>
                <span>利息(元)</span>
                <strong>${money(row.interest)}</strong>
              </div>
              <div>
                <span>剩余本金</span>
                <strong>${moneyCompact(row.balance)}</strong>
              </div>
            </div>
          </article>
        `
      )
      .join("");

    toggleScheduleButton.textContent = scheduleExpanded ? "收起明细 ↑" : "查看全部 ›";
  }

  function buildPeriodDate(period) {
    const date = new Date();
    date.setMonth(date.getMonth() + period - 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
  }

  function calculate(options = {}) {
    const values = getFormData();
    const validationError = validate(values);

    if (validationError) {
      showMessage(validationError, "error");
      return false;
    }

    const downPayment = values.price * (values.downPaymentRatio / 100);
    const loanAmount = values.price - downPayment;

    if (loanAmount <= 0) {
      showMessage("贷款金额必须大于0", "error");
      return false;
    }

    const months = values.years * 12;
    const monthlyRate = values.annualRate / 100 / 12;
    const calculation =
      values.repaymentType === "equal_principal"
        ? calculateEqualPrincipal(loanAmount, monthlyRate, months)
        : calculateEqualInstallment(loanAmount, monthlyRate, months);

    currentResult = {
      values,
      loanAmount,
      monthlyPayment: calculation.monthlyPayment,
      totalInterest: calculation.totalInterest,
      totalPayment: calculation.totalPayment,
    };
    currentSchedule = calculation.schedule;

    renderResults(values, currentResult);
    renderSchedule(currentSchedule);
    showMessage("计算完成", "success");

    if (options.scrollToResult) {
      document.querySelector("#resultTitle").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    return true;
  }

  async function copyResult() {
    if (!currentResult) {
      showMessage("请先计算后再复制结果", "error");
      return;
    }

    const { values } = currentResult;
    const repaymentLabel = values.repaymentType === "equal_principal" ? "等额本金" : "等额本息";
    const summary = [
      "车贷计算结果",
      `裸车价格：${money(values.price)}元`,
      `首付比例：${values.downPaymentRatio}%`,
      `贷款总额：${money(currentResult.loanAmount)}元`,
      `贷款年限：${values.years}年 (${values.years * 12}期)`,
      `贷款利率：${values.annualRate}%`,
      `还款方式：${repaymentLabel}`,
      `月供：${money(currentResult.monthlyPayment)}元`,
      `支付利息：${money(currentResult.totalInterest)}元`,
      `还款总额：${money(currentResult.totalPayment)}元`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      showMessage("结果已复制", "success");
    } catch (error) {
      showMessage("当前浏览器不支持自动复制", "error");
    }
  }

  function exportCsv() {
    if (!currentSchedule.length) {
      showMessage("暂无数据可导出", "error");
      return;
    }

    const header = ["期数", "日期", "月供", "本金", "利息", "剩余本金"];
    const rows = currentSchedule.map((row) => [
      row.period,
      buildPeriodDate(row.period),
      money(row.monthly),
      money(row.principal),
      money(row.interest),
      money(row.balance),
    ]);
    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const fileName = `车贷还款明细_${Date.now()}.csv`;

    if (downloadLink.dataset.url) {
      URL.revokeObjectURL(downloadLink.dataset.url);
    }

    downloadLink.href = url;
    downloadLink.download = fileName;
    downloadLink.dataset.url = url;
    downloadLink.classList.add("is-visible");
    downloadLink.click();
    showMessage("CSV已生成，如未自动下载请点击下方链接", "success");
  }

  function resetCalculator() {
    form.reset();
    scheduleExpanded = false;
    calculate();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    calculate({ scrollToResult: true });
  });

  form.addEventListener("input", () => {
    showMessage("", "");
  });

  form.addEventListener("change", () => {
    showMessage("", "");
    calculate();
  });

  fixedCta.addEventListener("click", () => {
    calculate({ scrollToResult: true });
  });

  toggleScheduleButton.addEventListener("click", () => {
    scheduleExpanded = !scheduleExpanded;
    renderSchedule(currentSchedule);
  });

  copyButton.addEventListener("click", copyResult);
  exportButton.addEventListener("click", exportCsv);
  resetButton.addEventListener("click", resetCalculator);
  printButton.addEventListener("click", () => window.print());

  applyInitialDefaults();
  calculate();
})();
