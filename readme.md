# RentSplit – Smart Expense Tracker for Flatmates

## Overview

RentSplit is a full-stack web application designed to help flatmates manage shared expenses easily.
When multiple people live together, tracking who paid for what can quickly become confusing. RentSplit solves this by automatically splitting expenses and showing clear balances between group members.

The application calculates how much each person owes and keeps a transparent record of all expenses and settlements.

The main goal of the project is to remove manual calculations and prevent misunderstandings between roommates.

---

## Problem

People living together often share expenses such as:

* Rent
* Groceries
* Electricity bills
* Internet bills
* Food orders

Usually these are tracked using notes, spreadsheets, or chat messages. This leads to:

* Confusion about who owes money
* Manual calculations
* Forgotten payments
* Arguments between roommates

RentSplit automates the entire process.

---

## Solution

RentSplit allows users to:

* Create groups for shared living
* Add members to groups
* Record expenses
* Automatically split expenses
* Track balances
* Settle payments
* View transaction history

The system calculates balances instantly and updates them whenever an expense or settlement is added.

---

## Core Features

### User Authentication

* User registration
* Secure login
* Password hashing
* JWT based authentication

### Group Management

* Create a group for flatmates
* Invite members to join the group
* Admin role for group creator
* Remove members if necessary

### Expense Tracking

Users can add shared expenses with details such as:

* Expense title
* Total amount
* Who paid
* Participants involved
* Expense date

The system automatically calculates each member’s share.

### Multiple Split Options

The system supports different expense splitting methods:

1. Equal Split
   The amount is divided equally among all participants.

2. Custom Split
   Users manually enter the exact amount each participant should pay.

3. Percentage Split
   Users assign percentage shares to participants.

### Balance Calculation

The system automatically calculates:

* Who owes money
* Who should receive money
* Net balance per user

Balances update whenever an expense or settlement is recorded.

### Settlement System

Users can settle their debts by recording payments.

Example:
User A pays User B a certain amount.
The system reduces the outstanding balance accordingly.

### Dashboard

Each user can view a dashboard showing:

* Total amount owed
* Total amount to receive
* Net balance
* Recent activity
* Group expense summary

### Transaction History

Users can see a complete history of:

* All expenses
* All settlements
* Filters by date or group member

---

## System Architecture

Frontend and backend are separated to allow scalable development.

Frontend handles:

* User interface
* Form validation
* API communication

Backend handles:

* Business logic
* Authentication
* Database operations
* Balance calculations

---

## Tech Stack

Frontend

* React
* Tailwind CSS
* Axios

Backend

* Node.js
* Express.js
* Prisma ORM

Database

* PostgreSQL

Authentication

* JWT (JSON Web Tokens)
* bcrypt for password hashing

Deployment

* Frontend + Backend: Vercel
* Database: PostgreSQL

---

## Database Structure

### Users

Stores registered user information.

Fields

* id
* name
* email
* password_hash
* created_at

### Groups

Stores group details.

Fields

* id
* group_name
* description
* created_by
* created_at

### GroupMembers

Stores group membership information.

Fields

* id
* group_id
* user_id
* role

### Expenses

Stores expense records.

Fields

* id
* group_id
* title
* description
* total_amount
* paid_by
* split_type
* date
* created_at

### ExpenseShares

Stores how expenses are divided.

Fields

* id
* expense_id
* user_id
* share_amount

### Settlements

Stores payment settlements between users.

Fields

* id
* group_id
* paid_by
* paid_to
* amount
* date

---

## Balance Calculation Logic

For each expense:

1. The system calculates each participant's share.
2. The payer's total contribution is compared with their share.
3. If the payer paid more than their share, they should receive money from others.
4. Participants who paid less than their share owe money to the payer.

Final balance for each user is calculated as:

Net Balance = Total Paid − Total Share

Positive balance means the user should receive money.
Negative balance means the user owes money.

---

## Security Considerations

* Passwords are hashed before storage.
* All protected routes require authentication.
* Only group members can view group data.
* Only group admins can remove members.

---

## Future Improvements

Possible improvements include:

* Mobile application
* Real time notifications
* Recurring expenses
* Expense categories
* Charts and analytics
* Email reminders for pending payments
* Payment gateway integration

---

## Project Goal

The goal of this project is to demonstrate the design and implementation of a real world financial tracking system using modern web technologies.

It focuses on:

* clean architecture
* real world business logic
* secure authentication
* scalable backend design
* intuitive user experience

---

## License

This project is for educational and portfolio purposes.
