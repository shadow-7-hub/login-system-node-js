const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const db = require("../db");

/* ===========================
        REGISTER
=========================== */

router.post("/register", async (req, res) => {

    const {
        username,
        fullname,
        email,
        phone,
        dob,
        gender,
        password,
        confirmPassword
    } = req.body;

    // Required fields
    if (
        !username ||
        !fullname ||
        !email ||
        !password ||
        !confirmPassword
    ) {
        return res.redirect(
            "/register.html?error=" +
            encodeURIComponent("Please fill all required fields.")
        );
    }

    // Password confirmation
    if (password !== confirmPassword) {
        return res.redirect(
            "/register.html?error=" +
            encodeURIComponent("Passwords do not match.")
        );
    }

    // Check existing user
    db.query(
        "SELECT * FROM users WHERE username=? OR email=?",
        [username, email],
        async (err, result) => {

            if (err) {
                console.log(err);
                return res.redirect(
                    "/register.html?error=" +
                    encodeURIComponent("Database Error.")
                );
            }

            if (result.length > 0) {
                return res.redirect(
                    "/register.html?error=" +
                    encodeURIComponent("Username or Email already exists.")
                );
            }

            try {

                const hashedPassword = await bcrypt.hash(password, 10);

                db.query(
                    `INSERT INTO users
                    (username, fullname, email, phone, dob, gender, password)
                    VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        username,
                        fullname,
                        email,
                        phone,
                        dob,
                        gender,
                        hashedPassword
                    ],
                    (err, result) => {

                        if (err) {
                            console.log(err);

                            return res.redirect(
                                "/register.html?error=" +
                                encodeURIComponent("Registration Failed.")
                            );
                        }

                        // Auto Login
                        req.session.user = {
                            id: result.insertId,
                            username: username,
                            fullname: fullname
                        };

                        return res.redirect("/dashboard");

                    }
                );

            } catch (error) {

                console.log(error);

                return res.redirect(
                    "/register.html?error=" +
                    encodeURIComponent("Something went wrong.")
                );

            }

        }
    );

});


/* ===========================
          LOGIN
=========================== */



    router.post("/login", (req, res) => {

    console.log("LOGIN ROUTE HIT");


    const { login, password } = req.body;

    if (!login || !password) {

        return res.redirect(
            "/login.html?error=" +
            encodeURIComponent("Please enter Username/Email and Password.")
        );

    }

    db.query(
        "SELECT * FROM users WHERE username=? OR email=?",
        [login, login],
        async (err, result) => {

            if (err) {

                console.log(err);

                return res.redirect(
                    "/login.html?error=" +
                    encodeURIComponent("Database Error.")
                );

            }

            if (result.length === 0) {

                return res.redirect(
                    "/login.html?error=" +
                    encodeURIComponent("User not found.")
                );

            }

            const user = result[0];

            try {

                const match = await bcrypt.compare(
                    password,
                    user.password
                );

                if (!match) {

                    return res.redirect(
                        "/login.html?error=" +
                        encodeURIComponent("Incorrect Password.")
                    );

                }

                req.session.user = {
                    id: user.id,
                    username: user.username,
                    fullname: user.fullname
                };

                return res.redirect("/dashboard");

            } catch (error) {

                console.log(error);

                return res.redirect(
                    "/login.html?error=" +
                    encodeURIComponent("Login Failed.")
                );

            }

        }
    );

});

module.exports = router;