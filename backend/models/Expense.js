import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
    "Rent",
    "Electricity",
    "Salary",
    "Transport",
    "Marketing",
    "Packaging",
    "Misc",
    "Other",
];

const expenseSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
        category: { type: String, required: true, enum: EXPENSE_CATEGORIES, index: true },
        description: { type: String, trim: true },
        date: { type: Date, default: Date.now, index: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "StockAdmin" },
    },
    { timestamps: true }
);

export default mongoose.model("Expense", expenseSchema);
