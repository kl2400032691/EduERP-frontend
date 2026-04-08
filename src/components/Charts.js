import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement
} from "chart.js";

import { Bar, Pie } from "react-chartjs-2";

ChartJS.register(BarElement, CategoryScale, LinearScale, ArcElement);

export default function Charts() {
  const barData = {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    datasets: [
      {
        label: "Attendance",
        data: [80, 85, 78, 90, 88],
        backgroundColor: "#38bdf8"
      }
    ]
  };

  const pieData = {
    labels: ["Present", "Absent"],
    datasets: [
      {
        data: [85, 15],
        backgroundColor: ["#22c55e", "#ef4444"]
      }
    ]
  };

  return (
    <div style={{ display: "flex", gap: "40px", marginTop: "30px" }}>
      <div style={{ width: "400px" }}>
        <Bar data={barData} />
      </div>

      <div style={{ width: "300px" }}>
        <Pie data={pieData} />
      </div>
    </div>
  );
}