document.addEventListener("DOMContentLoaded", () => {
  const dateInput = document.getElementById("date");
  const fromSelect = document.getElementById("from");
  const erpInput = document.getElementById("erp");
  const searchInput = document.getElementById("searchInput");
  const challanDropdown = document.getElementById("challanDropdown");
  const challanList = document.getElementById("challanList");
  const selectedChallanText = document.getElementById("selectedChallanText");
  const clearBtn = document.getElementById("clearBtn");
  const closeBtn = document.getElementById("closeBtn");
  const liveTableContainer = document.getElementById("liveTableContainer");
  const liveTableBody = document.querySelector("#liveTable tbody");
  const summaryContainer = document.getElementById("summaryContainer");
  const summaryBody = document.querySelector("#summaryTable tbody");
  const saveBtn = document.getElementById("saveBtn");

  let masterData = [];
  let savedChallans = [];

  document.getElementById("refreshBtn").addEventListener("click", () => {
    location.reload();
  });

  // ✅ ERP number fetch
  fetch("https://script.google.com/macros/s/AKfycbwHXTDd_KONWOuBftqsBaLgvt6CCaVbnY_tQjs0C4Chkg1cMEiYcjKHYrJ2-v7tLwltpQ/exec")
    .then(res => res.text())
    .then(nextERP => {
      erpInput.value = nextERP;
    })
    .catch(err => {
      console.error("ERP fetch error:", err);
      erpInput.value = "ERP/??"; // fallback
    });

  // ✅ Date formatter
  function formatDate(dateStr) {
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // ✅ Set current date
  const today = new Date();
  dateInput.value = formatDate(today);

  // ✅ First fetch saved challans, then master data
  fetch("https://script.google.com/macros/s/AKfycby7eQCtGmiSJXPnLtv4yXdMrh-YEPGctuCfWtCjxZw_V_5fp6vcoyTa7cF6VFpMnob56w/exec")
  .then(res => res.json())
  .then(data => {
    // ✅ Normalize saved challans from mixed formats
    const normalize = (item) => {
      if (!item) return [];
      if (typeof item === "string") return item.split(",").map(s => s.trim()).filter(Boolean);
      if (typeof item === "object") {
        const val = item.ChallanNo || item["ChallanNo"] || item["Selected Challan No"];
        if (!val) return [];
        return String(val).split(",").map(s => s.trim()).filter(Boolean);
      }
      return [];
    };

    savedChallans = Array.isArray(data)
      ? [...new Set(data.flatMap(normalize))]
      : normalize(data);

    console.log("Already saved challans (normalized):", savedChallans);


      // ✅ Now fetch masterData only after savedChallans are ready
      return fetch("https://script.google.com/macros/s/AKfycbwUpRzlMW-z1QaQ5wtDMeUuGtuMi66R_r4fuU9IUGc1fpU7wGD-w0pFBUQrxK9HHwZeYg/exec");
    })
    .then(res => res.json())
    .then(data => {
      masterData = data;
      console.log("Fetched masterData:", masterData);

      // ✅ Populate From dropdown
      const fromValues = [...new Set(data.map(row => row.From).filter(Boolean))];
      fromSelect.innerHTML = `<option value="">Select Department</option>`;
      fromValues.forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        fromSelect.appendChild(option);
      });

      // ✅ Attach dropdown logic
      fromSelect.addEventListener("change", () => {
        const selectedFrom = fromSelect.value;
        const filteredChallans = masterData
  .filter(row => row.From === selectedFrom)
  .map(row => row.ChallanNo)
  .filter(challan => challan && !savedChallans.includes(challan));

  console.log("Selected From:", selectedFrom);
console.log("Filtered rows:", masterData.filter(row => row.From === selectedFrom));
console.log("Filtered challans:", filteredChallans);


        const uniqueChallans = [...new Set(filteredChallans)];
        challanList.innerHTML = uniqueChallans.map(challan => `
          <label>
            <span style="white-space: nowrap;">${challan}</span>
            <input type="checkbox" value="${challan}" />
          </label>
        `).join("");
            challanDropdown.classList.remove("hidden");
        selectedChallanText.textContent = "None";
        liveTableBody.innerHTML = "";
        liveTableContainer.classList.add("hidden");
        summaryContainer.classList.add("hidden");
      });

      // ✅ Update table live on selection
      challanList.addEventListener("change", () => {
        const selected = Array.from(challanList.querySelectorAll("input:checked"))
          .map(cb => cb.value);
        selectedChallanText.textContent = selected.length ? selected.join(", ") : "None";

        const filteredRows = masterData.filter(row => selected.includes(row.ChallanNo));

        // ✅ Grouping logic
        const grouped = {};
        filteredRows.forEach(row => {
          const key = `${row.RTF}|${row.Style}|${row.Color}|${row.Component}|${row.Size}`;
          if (!grouped[key]) {
            grouped[key] = {
              Date: new Set(),
              ChallanNo: new Set(),
              From: row.From,
              To: row.To,
              Comment: row.Comment,
              RTF: row.RTF,
              Style: row.Style,
              Color: row.Color,
              Component: row.Component,
              Size: row.Size,
              Qty: 0
            };
          }
          grouped[key].Date.add(row.Date);
          grouped[key].ChallanNo.add(row.ChallanNo);
          grouped[key].Qty += parseFloat(row.Qty) || 0;
        });

        // ✅ Render table
  liveTableBody.innerHTML = Object.values(grouped).map(row => {
  // ✅ Debug line yaha likho
  console.log("Grouped row.Date:", Array.from(row.Date));

  // ✅ Return HTML string
  return `
    <tr>
      <td>${Array.from(row.Date).map(d => formatDate(d)).join(", ")}</td>
      <td>${Array.from(row.ChallanNo).join(", ")}</td>
      <td>${row.From}</td>
      <td>${row.To}</td>
      <td>${row.Comment}</td>
      <td>${row.RTF}</td>
      <td>${row.Style}</td>
      <td>${row.Color}</td>
      <td>${row.Component}</td>
      <td>${row.Size}</td>
      <td>${row.Qty || 0}</td>
    </tr>
  `;
}).join("");


        // ✅ Add total row
        const totalQty = Object.values(grouped).reduce((sum, row) => sum + (row.Qty || 0), 0);
     liveTableBody.innerHTML += `
  <tr style="font-weight:bold; background:#f0f0f0;">
    <td colspan="10" style="text-align:right;">Total Qty</td>
    <td>${totalQty}</td>
  </tr>
`;

        liveTableContainer.classList.remove("hidden");

        // ✅ Summary Table
        const dateSummary = {};
        filteredRows.forEach(row => {
          if (!dateSummary[row.Date]) dateSummary[row.Date] = 0;
          dateSummary[row.Date] += parseFloat(row.Qty) || 0;
        });

        let sNo = 1;
        let grandTotal = 0;
        summaryBody.innerHTML = Object.entries(dateSummary).map(([date, qty]) => {
          grandTotal += qty;
          return `
            <tr>
              <td>${sNo++}</td>
              <td>${formatDate(date)}</td>
              <td>${qty}</td>
            </tr>
          `;
        }).join("");

summaryBody.innerHTML += `
  <tr style="font-weight:bold; background:#f0f0f0;">
    <td></td>
    <td style="text-align:right;">Total</td>
    <td>${grandTotal}</td>
  </tr>
`;


        summaryContainer.classList.remove("hidden");
      });
    });

// ✅ Clear Button: uncheck all checkboxes
clearBtn.addEventListener("click", () => {
  const allCheckboxes = challanList.querySelectorAll("input[type='checkbox']");
  allCheckboxes.forEach(cb => cb.checked = false);

  selectedChallanText.textContent = "None";
  liveTableBody.innerHTML = "";
  summaryBody.innerHTML = "";
  liveTableContainer.classList.add("hidden");
  summaryContainer.classList.add("hidden");
});

// ✅ Close Button: hide dropdown
closeBtn.addEventListener("click", () => {
  challanDropdown.classList.add("hidden");
});

// ✅ Select All Button: check all checkboxes
document.getElementById("selectAllBtn").addEventListener("click", () => {
  const allCheckboxes = challanList.querySelectorAll("input[type='checkbox']");
  allCheckboxes.forEach(cb => cb.checked = true);

  const selected = Array.from(allCheckboxes).map(cb => cb.value);
  selectedChallanText.textContent = selected.length ? selected.join(", ") : "None";

  challanList.dispatchEvent(new Event("change"));
});

  // --- Save Data button logic ---
  saveBtn.addEventListener("click", () => {
  const currentDate = formatDate(new Date());
  const erp = document.getElementById("erp").value || "(blank)";
  const selectedChallans = selectedChallanText.textContent;

  // ✅ Table rows for PDF
 const pdfRows = Array.from(document.querySelectorAll("#liveTable tbody tr"))
  .map(tr => Array.from(tr.querySelectorAll("td")).map(td => td.textContent.trim()))
  .filter(row => row[0] !== "Total Qty");



  // ⬇️ YAHI PE headings define karo
  const headings = ["Challan Date","Challan No","From","To","Comment","RTF","Style","Color","Component","Size","Qty"];

  // ✅ Convert pdfRows to objects
  const tableData = pdfRows
    .filter(row => row.length === 11 && row[0] !== "Total Qty")
    .map(row => {
      const obj = {};
      headings.forEach((key, i) => obj[key] = row[i]);
      return obj;
    });
 
   const totalQty = tableData.reduce((sum, row) => sum + (parseFloat(row["Qty"]) || 0), 0);
  pdfRows.push([
  "", "", "", "", "", "", "", "", "", "Total Qty", totalQty.toString()
]);

  // ✅ Now map to sheetRows using column names
const sheetRows = tableData.map(row => [
  currentDate,                     // Column A: Current Date                            // Column B: ERP No
  row["Challan Date"],            // ✅ already formatted string like "01-Nov-2025, 02-Nov-2025"
 // Column C: Proper Challan Date
  row["Challan No"],               // Column D: Selected Challan No ✅ FIXED
  row["From"],                     // Column E
  row["To"],                       // Column F
  row["Comment"],                  // Column G
  row["RTF"],                      // Column H
  row["Style"],                    // Column I
  row["Color"],                    // Column J
  row["Component"],                // Column K
  row["Size"],                     // Column L
  row["Qty"]                       // Column M
]);



    const summaryRows = Array.from(document.querySelectorAll("#summaryTable tbody tr")).map(tr =>
      Array.from(tr.querySelectorAll("td")).map(td => td.textContent.trim())
    );

    // Create PDF
    const pdf = new window.jspdf.jsPDF({ orientation: 'landscape' });

    pdf.setFontSize(16);
    pdf.text("Rainbow Challan Summary", 14, 15);

    const from = document.getElementById("from").value || "(not selected)";
    const date = document.getElementById("date").value;

    pdf.setFontSize(10);
    pdf.text(`Date: ${date}`, 14, 25);
    pdf.text(`From: ${from}`, 14, 32);
    pdf.text(`Challan No (ERP): ${erp}`, 14, 39); // ✅ shift upward by 4 units


    pdf.text(`Selected Challans: ${selectedChallanText.textContent}`, 15, 45, {
  maxWidth: 270,       // ✅ wrap within 270 units
  align: 'left'
});

const challanCount = selectedChallanText.textContent.split(",").length;
const challanOffset = challanCount > 10 ? 20 : 0; // ✅ shift if more than 10 challans

    // Main Table for PDF
    pdf.setFontSize(14);
    pdf.text("Challan Details", 14, 60 + challanOffset);

   pdf.autoTable({
  startY: 65 + challanOffset,
  head: [["From","To","Comment","RTF","Style","Color","Component","Size","Qty"]],
  body: pdfRows.map(row => row.slice(2)),
  tableWidth: 'auto',
  styles: {
    fontSize: 9,
    cellPadding: 2,
    halign: 'center',
    valign: 'middle',
    overflow: 'visible',
    whiteSpace: 'nowrap'
  },
  theme: 'grid',

  // ✅ Reserve space at the top on every page
  margin: { top: 50 },

  // ✅ Draw ERP header on pages 2+
didDrawPage: (data) => {
  const pageNumber = pdf.internal.getCurrentPageInfo().pageNumber;

  // ✅ ERP number top-left (sirf 2nd page se)
  if (pageNumber > 1) {
    pdf.setFontSize(10);
    pdf.text(`Challan No (ERP): ${erp}`, 14, 35);
  }

  // ✅ Page number bottom center (sabhi pages par)
  pdf.setFontSize(10);
  pdf.text(
    String(pageNumber), // 👈 sirf number show karega
    pdf.internal.pageSize.getWidth() / 2,   // center horizontally
    pdf.internal.pageSize.getHeight() - 10, // 10 units above bottom
    { align: 'center' }
  );
}

});


    // Summary Table
    let finalY = pdf.lastAutoTable.finalY + 10;
    pdf.setFontSize(14);
    pdf.text("Summary by Date", 14, finalY);
pdf.autoTable({
  startY: finalY + 5 + challanOffset,
  head: [["S.No","Challan Date","Total Qty"]],
  body: summaryRows,
  styles: {
    fontSize: 10,
    cellPadding: 3,
    halign: 'center',
    valign: 'middle'
  },
  columnStyles: {
    0: { cellWidth: 50 },
    1: { cellWidth: 50 },
    2: { cellWidth: 50 }
  },
  theme: 'grid',

  // ✅ Reserve space at the top on every page
  margin: { top: 50 },

  // ✅ ERP header on pages 2+
didDrawPage: (data) => {
  const pageNumber = pdf.internal.getCurrentPageInfo().pageNumber;

  // ✅ ERP number top-left (sirf 2nd page se)
  if (pageNumber > 1) {
    pdf.setFontSize(10);
    pdf.text(`Challan No (ERP): ${erp}`, 14, 35);
  }

  // ✅ Page number bottom center (sabhi pages par)
  pdf.setFontSize(10);
  pdf.text(
    String(pageNumber), // 👈 sirf number show karega
    pdf.internal.pageSize.getWidth() / 2,   // center horizontally
    pdf.internal.pageSize.getHeight() - 10, // 10 units above bottom
    { align: 'center' }
  );
}

});

    // Save PDF
    pdf.save("ERP_Dashboard.pdf");

    // Save to Google Sheet
    fetch("https://script.google.com/macros/s/AKfycbwVJ-zB0Xp0Sf-7gnG3kuqdh7NmTRmX09MOOSn33zFTGIzbR_48pB0PBZSNt9lU7s-9EA/exec", {
      method: "POST",
      mode:"no-cors",
      body: JSON.stringify({
        sheet: "SAVED DATA",
        data: sheetRows
      }),
      headers: { "Content-Type": "application/json" }
    })
    .then(res => res.text())
    .then(msg => alert("Data saved to sheet & PDF downloaded!"))
    .catch(err => alert("Error saving data: " + err));

  });
});


