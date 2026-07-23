require("dotenv").config();
const express = require("express");
const session = require("express-session");
const app = express();

const db = require("./db");


app.use(express.urlencoded({ extended: true }));
app.use(express.json());


app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));

// This line is REQUIRED
app.use(express.static("public"));

const authRoutes = require("./routes/auth");
app.use("/", authRoutes);

app.get("/dashboard", (req, res) => {

    if (!req.session.user) {
        return res.redirect("/login.html");
    }

    res.sendFile(__dirname + "/public/dashboard.html");

});
app.get("/edit-profile", (req, res) => {

    if (!req.session.user) {
        return res.redirect("/login.html");
    }

    res.sendFile(__dirname + "/public/edit-profile.html");

});

app.get("/change-password", (req, res) => {

    if (!req.session.user) {
        return res.redirect("/login.html");
    }

    res.sendFile(__dirname + "/public/change-password.html");

});


app.get("/user", (req, res) => {

    if (!req.session.user) {
        return res.json({ error: true });
    }

    db.query(
        "SELECT username, fullname, email, phone, dob, gender FROM users WHERE id = ?",
        [req.session.user.id],
        (err, result) => {

            if (err) {
                return res.json({ error: true });
            }

            if (result.length === 0) {
                return res.json({ error: true });
            }

            res.json(result[0]);

        }
    );

});
app.get("/logout", (req, res) => {

    req.session.destroy((err) => {
        if (err) {
            return res.send("Logout failed.");
        }

        res.clearCookie("connect.sid");
        res.redirect("/login.html");
    });

});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(`Server running on http://localhost:${PORT}`);

});