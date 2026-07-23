## Setup

1. Install Node.js

2. Install MySQL

3. Import database.sql

4. Copy

```
.env.example
```

to

```
.env
```

5. Edit

```
DB_PASSWORD=your_mysql_password
```

6. Install packages

```
npm install
```

7. Start

```
node server.js
```

# Login System - Database Setup Guide (Ubuntu & Windows)

This guide documents the full process of importing the database and configuring the app to connect to MySQL, based on issues encountered and fixed during setup.

---

## Prerequisites

- MySQL Server installed (Ubuntu: `sudo apt install mysql-server` / Windows: MySQL Installer, XAMPP, or WAMP)
- `database.sql` file present in the project folder
- Node.js project with a `.env` file for configuration

---

## Important: Know Your Prompt

Two different prompts are used throughout this process — mixing them up is the most common mistake.

- `$` → **bash/shell prompt**. Used for `sudo`, `nano`, redirection (`<`), and running scripts.
- `mysql>` → **MySQL shell prompt**. Used only for SQL statements ending in `;`.

Shell commands (like `sudo mysql ... < file.sql`) will NOT work inside `mysql>`.
SQL commands (like `CREATE USER ...`) will NOT work at the bash `$` prompt.

---

## Step 1: Check the Database File Encoding (Ubuntu)

Some `.sql` files (especially ones edited on Windows/Notepad) are saved as UTF-16, which breaks MySQL imports with a `null byte` error.

Check the encoding:
```bash
file database.sql
```

If it says `UTF-16`, convert it to UTF-8:
```bash
iconv -f UTF-16LE -t UTF-8 database.sql -o database_fixed.sql
```

If it already says `UTF-8` or `ASCII`, skip this step.

---

## Step 2: Import the Database

### Ubuntu
```bash
sudo mysql < database_fixed.sql
```
(Use `database.sql` instead of `database_fixed.sql` if no encoding conversion was needed.)

If your `.sql` file does NOT already contain `CREATE DATABASE`, create it first:
```bash
sudo mysql -e "CREATE DATABASE login_system;"
sudo mysql login_system < database.sql
```

### Windows (Command Prompt / PowerShell)
```cmd
mysql -u root -p login_system < database.sql
```
(Enter your MySQL root password when prompted.)

If `mysql` is not recognized as a command, add MySQL's `bin` folder to your PATH environment variable, e.g.:
---

## Step 3: Create a Dedicated App User (Do NOT use root in your app)

On Ubuntu, `root` typically uses `auth_socket` authentication (no password), which does NOT work for Node.js/TCP connections. Create a separate user instead.

### Ubuntu
```bash
sudo mysql
```
Inside the `mysql>` prompt:
```sql
CREATE USER 'login_app'@'localhost' IDENTIFIED BY 'YourPassword123!';
GRANT ALL PRIVILEGES ON login_system.* TO 'login_app'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Windows
```cmd
mysql -u root -p
```
Then the same SQL as above.

Note: The database must already exist before running `GRANT ... ON login_system.*` — so always import the database (Step 2) BEFORE creating the user.

---

## Step 4: Generate a Session Secret

The `SESSION_SECRET` should be a long, random string used to sign session cookies securely. Here are ways to generate one depending on your OS:

### Ubuntu / Linux / macOS
```bash
openssl rand -hex 32
```
This is available by default on virtually all Linux distros and macOS.

### Windows
Windows does not include `openssl` by default. You have a few options:

**Option A — Use Git Bash (if you have Git installed)**
Git for Windows includes a bash environment with `openssl` built in.
1. Right-click in your project folder → "Git Bash Here" (or open Git Bash from the Start menu)
2. Run:
```bash
openssl rand -hex 32
```

**Option B — Use WSL (Windows Subsystem for Linux)**
If you have WSL installed:
1. Open your WSL terminal (e.g., Ubuntu on WSL)
2. Run:
```bash
openssl rand -hex 32
```

**Option C — Use Node.js directly (works on any OS, no extra install needed)**
Since you already have Node.js installed for this project, this is often the easiest option:
```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
This uses Node's built-in `crypto` module and prints the same style of random hex string — no need for `openssl` at all.

**Option D — Use PowerShell**
```powershell
-join ((1..32) | ForEach-Object { '{0:X2}' -f (Get-Random -Minimum 0 -Maximum 256) }).ToLower()
```
This generates a random 64-character hex string using PowerShell natively, no extra tools needed.

Whichever method you use, copy the resulting string and paste it as your `SESSION_SECRET` value in `.env`. Never reuse the same secret across different projects, and never commit it to GitHub.

## Step 5: Create the `.env` File

```bash
nano .env
```
(Windows: create `.env` using any text editor and save as UTF-8, no `.txt` extension.)

Paste and fill in:
```dotenv
DB_HOST=localhost
DB_USER=login_app
DB_PASSWORD=YourPassword123!
DB_NAME=login_system

SESSION_SECRET=<paste generated hex string here>

PORT=3000
```

---

## Step 6: Protect Your Credentials

Make sure `.env` is ignored by git so passwords never get pushed to GitHub:
```bash
echo ".env" >> .gitignore
```

---

## Step 7: Run the App

```bash
npm start
```

If you see `Access denied for user ... (using password: YES)`:
- Confirm the user exists:
```bash
sudo mysql -e "SELECT user, host, plugin FROM mysql.user WHERE user='login_app';"
```
- Reset the password to match `.env` exactly:
```sql
ALTER USER 'login_app'@'localhost' IDENTIFIED BY 'NewPassword123!';
FLUSH PRIVILEGES;
```
- Check `.env` for typos, extra spaces, or accidental quotes around the password.

---

## Summary of Common Issues Encountered

| Problem | Cause | Fix |
|---|---|---|
| SQL command typed at bash prompt (or vice versa) | Confusing `$` and `mysql>` prompts | Always check which prompt you're at |
| `ASCII '\0' appeared in the statement` | `.sql` file saved as UTF-16 (Windows editor) | Convert with `iconv -f UTF-16LE -t UTF-8` |
| `Access denied for user 'root'@'localhost'` | Ubuntu root uses `auth_socket`, no real password | Create a dedicated MySQL user instead |
| `Access denied for user 'login_app'@'localhost' (using password: YES)` | Password in `.env` doesn't match MySQL | Reset password with `ALTER USER`, match `.env` exactly |
