import React from "react";
import Chart from "react-apexcharts";

export default function ResultCard({ result }) {

  if (!result) return null;

  const probability = Math.round(result.probability * 100);

  const riskLevel =
    probability < 40 ? "Low" :
    probability < 70 ? "Medium" :
    "High";

  const lineOptions = {

    chart: {
      toolbar: { show: false },
      background: "transparent",
      dropShadow: {
        enabled: true,
        top: 4,
        left: 0,
        blur: 8,
        opacity: 0.35
      }
    },

    /* THIS REMOVES THE NUMBERS */
    dataLabels: {
      enabled: false
    },

    stroke: {
      curve: "smooth",
      width: 4
    },

    markers: {
      size: 0
    },

    colors: ["#00E0FF", "#FF3CAC"],

    fill: {
      type: "gradient",
      gradient: {
        shade: "dark",
        type: "vertical",
        gradientToColors: ["#FF3CAC"],
        opacityFrom: 0.45,
        opacityTo: 0.05
      }
    },

    grid: {
      borderColor: "rgba(255,255,255,0.08)"
    },

    xaxis: {
      categories: [
        "Jan","Feb","Mar","Apr","May","Jun",
        "Jul","Aug","Sep","Oct","Nov","Dec"
      ],
      labels: {
        style: { colors: "#9CA3AF" }
      }
    },

    yaxis: {
      labels: {
        style: { colors: "#9CA3AF" }
      }
    },

    tooltip: {
      theme: "dark"
    },

    legend: {
      labels: { colors: "#fff" }
    }

  };

  const lineSeries = [
    {
      name: "Population Risk",
      data: [320,380,300,340,120,260,210,240,250,180,150,200]
    },
    {
      name: "Your Risk",
      data: Array(12).fill(probability)
    }
  ];

  const circleOptions = (color) => ({
    chart: { sparkline: { enabled: true } },
    stroke: { lineCap: "round" },
    colors: [color],
    plotOptions: {
      radialBar: {
        hollow: { size: "65%" },
        track: { background: "#1f2937" },
        dataLabels: {
          name: { show: false },
          value: {
            fontSize: "22px",
            color: "#fff",
            offsetY: 5
          }
        }
      }
    }
  });

  const confidence = 76;
  const healthIndex = Math.max(10, 100 - probability);

  return (

    <div className="result-card-dark">

      <h2 className="result-title">AI Risk Analytics</h2>

      <p className="result-subtitle">
        Risk Level: {riskLevel}
      </p>

      <div style={{ marginTop: "20px" }}>

        <Chart
          options={lineOptions}
          series={lineSeries}
          type="area"
          height={320}
        />

      </div>

      <h3 className="probability-text">
        {probability}% Probability
      </h3>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "40px",
          gap: "20px"
        }}
      >

        <div className="kpi-card" style={{ textAlign: "center", flex: 1 }}>
          <Chart
            options={circleOptions("#FF3CAC")}
            series={[probability]}
            type="radialBar"
            height={200}
          />
          <p style={{ color: "#9CA3AF" }}>Risk Score</p>
        </div>

        <div className="kpi-card" style={{ textAlign: "center", flex: 1 }}>
          <Chart
            options={circleOptions("#00E0FF")}
            series={[confidence]}
            type="radialBar"
            height={200}
          />
          <p style={{ color: "#9CA3AF" }}>Model Confidence</p>
        </div>

        <div className="kpi-card" style={{ textAlign: "center", flex: 1 }}>
          <Chart
            options={circleOptions("#7C3AED")}
            series={[healthIndex]}
            type="radialBar"
            height={200}
          />
          <p style={{ color: "#9CA3AF" }}>Health Index</p>
        </div>

      </div>

    </div>

  );

}