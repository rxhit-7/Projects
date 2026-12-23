/* =========================================================
   SpendWise — Chart.js Visualization Module
   Creates and updates all interactive charts with light/dark
   theme awareness and graceful empty states.
   ========================================================= */

const SpendWiseCharts = (function () {
  'use strict';

  const instances = {};

  function getThemePalette() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      isDark: isDark,
      text: isDark ? '#CBD5E1' : '#475569',
      muted: isDark ? '#94A3B8' : '#64748B',
      grid: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)',
      surface: isDark ? '#111827' : '#FFFFFF',
      tooltipBg: isDark ? '#1E293B' : '#0F172A',
      tooltipBorder: isDark ? '#334155' : '#0F172A',
      income: isDark ? '#10B981' : '#059669',
      expense: '#F43F5E',
      trendLine: isDark ? '#14B8A6' : '#0D9488',
      trendFill: isDark ? 'rgba(20, 184, 166, 0.16)' : 'rgba(13, 148, 136, 0.12)'
    };
  }

  function destroyChart(key) {
    if (instances[key]) {
      instances[key].destroy();
      delete instances[key];
    }
  }

  function formatCompactTick(value, currencyCode) {
    const cfg = SpendWiseStorage.CURRENCIES[currencyCode] || SpendWiseStorage.CURRENCIES.INR;
    const abs = Math.abs(value);
    if (abs >= 1000000) return cfg.symbol + (value / 1000000).toFixed(1) + 'M';
    if (abs >= 1000) return cfg.symbol + (value / 1000).toFixed(abs % 1000 === 0 ? 0 : 1) + 'k';
    return cfg.symbol + value;
  }

  function buildTooltipConfig(palette, currencyCode) {
    return {
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      titleColor: '#F8FAFC',
      bodyColor: '#E2E8F0',
      padding: 11,
      cornerRadius: 9,
      displayColors: true,
      boxPadding: 5,
      callbacks: {
        label: function (ctx) {
          const val = ctx.parsed && typeof ctx.parsed === 'object' ? ctx.parsed.y : ctx.parsed;
          const label = ctx.dataset.label || ctx.label || '';
          return ' ' + label + ': ' + SpendWiseStorage.formatCurrency(val, currencyCode);
        }
      }
    };
  }

  function hasChartJs() {
    return typeof window.Chart === 'function';
  }

  /* -------------------- Dashboard: Income vs Expense Bar -------------------- */

  function renderDashboardBar(series, currencyCode) {
    const canvas = document.getElementById('dashBarChart');
    const emptyEl = document.getElementById('dashBarEmpty');
    if (!canvas || !emptyEl) return;

    const hasData = series.income.some(function (v) { return v > 0; }) ||
      series.expense.some(function (v) { return v > 0; });

    if (!hasData || !hasChartJs()) {
      destroyChart('dashBar');
      canvas.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    canvas.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    const palette = getThemePalette();
    destroyChart('dashBar');

    instances.dashBar = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: series.labels,
        datasets: [
          {
            label: 'Income',
            data: series.income,
            backgroundColor: palette.income,
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 28
          },
          {
            label: 'Expense',
            data: series.expense,
            backgroundColor: palette.expense,
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: buildTooltipConfig(palette, currencyCode)
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: palette.muted, font: { family: 'Inter, sans-serif', size: 12 } }
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: palette.grid },
            ticks: {
              color: palette.muted,
              font: { family: 'Inter, sans-serif', size: 11 },
              maxTicksLimit: 6,
              callback: function (value) { return formatCompactTick(value, currencyCode); }
            }
          }
        }
      }
    });
  }

  /* -------------------- Dashboard: Expense Category Doughnut -------------------- */

  function renderDashboardDoughnut(categoryTotals, currencyCode) {
    const canvas = document.getElementById('dashDoughnutChart');
    const emptyEl = document.getElementById('dashDoughnutEmpty');
    const centerEl = document.getElementById('dashDoughnutCenter');
    const totalEl = document.getElementById('dashDoughnutTotal');
    const legendEl = document.getElementById('dashDoughnutLegend');
    if (!canvas || !emptyEl || !legendEl) return;

    const entries = Object.entries(categoryTotals).sort(function (a, b) {
      return b[1] - a[1];
    });
    const total = entries.reduce(function (sum, item) { return sum + item[1]; }, 0);

    if (entries.length === 0 || total <= 0 || !hasChartJs()) {
      destroyChart('dashDoughnut');
      canvas.classList.add('hidden');
      if (centerEl) centerEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      legendEl.innerHTML = '';
      return;
    }

    canvas.classList.remove('hidden');
    if (centerEl) centerEl.classList.remove('hidden');
    emptyEl.classList.add('hidden');
    if (totalEl) totalEl.textContent = SpendWiseStorage.formatCurrency(total, currencyCode);

    const palette = getThemePalette();
    const labels = entries.map(function (item) { return item[0]; });
    const values = entries.map(function (item) { return item[1]; });
    const colors = labels.map(function (name) {
      return SpendWiseStorage.getCategoryMeta(name).color;
    });

    destroyChart('dashDoughnut');

    instances.dashDoughnut = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderColor: palette.surface,
          borderWidth: 3,
          hoverOffset: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: palette.tooltipBg,
            titleColor: '#F8FAFC',
            bodyColor: '#E2E8F0',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function (ctx) {
                const val = ctx.parsed;
                const pct = ((val / total) * 100).toFixed(1);
                return ' ' + ctx.label + ': ' + SpendWiseStorage.formatCurrency(val, currencyCode) + ' (' + pct + '%)';
              }
            }
          }
        }
      }
    });

    // Build crisp custom legend showing top categories
    legendEl.innerHTML = entries.slice(0, 6).map(function (item) {
      const name = item[0];
      const val = item[1];
      const pct = Math.round((val / total) * 100);
      const color = SpendWiseStorage.getCategoryMeta(name).color;
      return (
        '<div class="legend-item">' +
          '<div class="legend-item-left">' +
            '<span class="legend-color" style="background:' + color + '"></span>' +
            '<span class="legend-name">' + SpendWiseStorage.escapeHtml(name) + '</span>' +
          '</div>' +
          '<span class="legend-pct">' + pct + '%</span>' +
        '</div>'
      );
    }).join('');
  }

  /* -------------------- Reports: Monthly Spending Trends Line -------------------- */

  function renderReportTrend(series, currencyCode) {
    const canvas = document.getElementById('reportTrendChart');
    const emptyEl = document.getElementById('reportTrendEmpty');
    if (!canvas || !emptyEl) return;

    const hasData = series.expense.some(function (v) { return v > 0; });
    if (!hasData || !hasChartJs()) {
      destroyChart('reportTrend');
      canvas.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    canvas.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    const palette = getThemePalette();
    destroyChart('reportTrend');

    instances.reportTrend = new Chart(canvas, {
      type: 'line',
      data: {
        labels: series.labels,
        datasets: [{
          label: 'Monthly Spending',
          data: series.expense,
          borderColor: palette.trendLine,
          backgroundColor: palette.trendFill,
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointBackgroundColor: palette.surface,
          pointBorderColor: palette.trendLine,
          pointBorderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: buildTooltipConfig(palette, currencyCode)
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: palette.muted, font: { family: 'Inter, sans-serif', size: 12 } }
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: palette.grid },
            ticks: {
              color: palette.muted,
              font: { family: 'Inter, sans-serif', size: 11 },
              maxTicksLimit: 6,
              callback: function (value) { return formatCompactTick(value, currencyCode); }
            }
          }
        }
      }
    });
  }

  /* -------------------- Reports: Income vs Expense Comparison -------------------- */

  function renderReportComparison(series, currencyCode) {
    const canvas = document.getElementById('reportCompareChart');
    const emptyEl = document.getElementById('reportCompareEmpty');
    if (!canvas || !emptyEl) return;

    const hasData = series.income.some(function (v) { return v > 0; }) ||
      series.expense.some(function (v) { return v > 0; });

    if (!hasData || !hasChartJs()) {
      destroyChart('reportCompare');
      canvas.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    canvas.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    const palette = getThemePalette();
    destroyChart('reportCompare');

    instances.reportCompare = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: series.labels,
        datasets: [
          {
            label: 'Income',
            data: series.income,
            backgroundColor: palette.income,
            borderRadius: 5,
            borderSkipped: false,
            maxBarThickness: 24
          },
          {
            label: 'Expense',
            data: series.expense,
            backgroundColor: palette.expense,
            borderRadius: 5,
            borderSkipped: false,
            maxBarThickness: 24
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              color: palette.text,
              font: { family: 'Inter, sans-serif', size: 12 }
            }
          },
          tooltip: buildTooltipConfig(palette, currencyCode)
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: palette.muted, font: { family: 'Inter, sans-serif', size: 12 } }
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: palette.grid },
            ticks: {
              color: palette.muted,
              font: { family: 'Inter, sans-serif', size: 11 },
              maxTicksLimit: 6,
              callback: function (value) { return formatCompactTick(value, currencyCode); }
            }
          }
        }
      }
    });
  }

  /* -------------------- Reports: Category Distribution -------------------- */

  function renderReportCategoryChart(categoryTotals, currencyCode) {
    const canvas = document.getElementById('reportCategoryChart');
    const emptyEl = document.getElementById('reportCategoryEmpty');
    if (!canvas || !emptyEl) return;

    const entries = Object.entries(categoryTotals).sort(function (a, b) {
      return b[1] - a[1];
    });
    const total = entries.reduce(function (sum, item) { return sum + item[1]; }, 0);

    if (entries.length === 0 || total <= 0 || !hasChartJs()) {
      destroyChart('reportCategory');
      canvas.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    canvas.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    const palette = getThemePalette();
    const labels = entries.map(function (item) { return item[0]; });
    const values = entries.map(function (item) { return item[1]; });
    const colors = labels.map(function (name) {
      return SpendWiseStorage.getCategoryMeta(name).color;
    });

    destroyChart('reportCategory');

    instances.reportCategory = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderColor: palette.surface,
          borderWidth: 3,
          hoverOffset: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: palette.tooltipBg,
            titleColor: '#F8FAFC',
            bodyColor: '#E2E8F0',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function (ctx) {
                const val = ctx.parsed;
                const pct = ((val / total) * 100).toFixed(1);
                return ' ' + ctx.label + ': ' + SpendWiseStorage.formatCurrency(val, currencyCode) + ' (' + pct + '%)';
              }
            }
          }
        }
      }
    });
  }

  return {
    renderDashboardBar: renderDashboardBar,
    renderDashboardDoughnut: renderDashboardDoughnut,
    renderReportTrend: renderReportTrend,
    renderReportComparison: renderReportComparison,
    renderReportCategoryChart: renderReportCategoryChart
  };
})();
