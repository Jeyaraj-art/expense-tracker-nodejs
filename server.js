const express = require("express");
const fs = require("fs");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const FILE = "expenses.json";

// Get all expenses
app.get("/expenses", (req, res) => {
    const data = fs.readFileSync(FILE, "utf8");
    res.json(JSON.parse(data));
});

// Add new expense
app.post("/expenses", (req, res) => {
    console.log("Received from frontend:", req.body); // 👈 ADD THIS

    const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    data.push(req.body);
    fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
    res.send("Saved");
});
// Update expense
app.put("/expenses/:id", (req, res) => {
    const id = Number(req.params.id);
    let data = JSON.parse(fs.readFileSync(FILE, "utf8"));

    data = data.map(exp =>
        exp.id === id ? req.body : exp
    );

    fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
    res.send("Updated");
});


// Start server
app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});
