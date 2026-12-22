import React from "react";
import Chart from "react-apexcharts";

export default function RiskGraph({ probability }) {

  const options = {
    chart: {
      toolbar: { show: false },
      background: "transparent"
    },
    stroke: {
      curve: "smooth",
      width: 3
    },
    colors: ["#00E0FF", "#FF3CAC"],
    grid: {
      borderColor: "rgba(255,255,255,0.1)"
    },
    xaxis: {
      categories: [
        "Jan","Feb","Mar","Apr","May","Jun",
        "Jul","Aug","Sep","Oct","Nov","Dec"
      ],
      labels: {
        style: { colors: "#aaa" }
      }
    },
    yaxis: {
      labels: {
        style: { colors: "#aaa" }
      }
    },
    tooltip: {
      theme: "dark"
    },
    legend: {
      labels: { colors: "#fff" }
    }
  };

  const series = [
    {
      name: "Population Risk",
      data: [320,380,300,340,120,260,210,240,250,180,150,200]
    },
    {
      name: "Your Risk",
      data: Array(12).fill(probability)
    }
  ];

  return (

    <Chart
      options={options}
      series={series}
      type="line"
      height={320}
    />

  );

}