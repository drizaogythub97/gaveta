"use client";

import { AlertCircle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateOnly } from "@/lib/dashboard/dates";
import {
  digitsToBRL,
  digitsToDecimalString,
  digitsToNumber,
  formatBRL,
  sanitizeDigits,
} from "@/lib/products/format";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  type Expense,
  type ExpenseCategory,
} from "@/lib/types/expenses";
import { cn } from "@/lib/utils";

import { addExpense, deleteExpense } from "./expenses-actions";

type Feedback = { kind: "success" | "error"; message: string } | null;

export function ExpensesClient({
  expenses,
  defaultDate,
  total,
}: {
  expenses: Expense[];
  defaultDate: string;
  total: number;
}) {
  return (
    <div className="moderno:gap-3.5 flex flex-col gap-6">
      <ExpenseForm defaultDate={defaultDate} />

      <section className="bg-primary text-primary-foreground moderno:rounded-2xl moderno:bg-card moderno:p-4 moderno:text-card-foreground moderno:ring-1 moderno:ring-border moderno:flex-wrap moderno:gap-x-3 moderno:gap-y-1 flex items-center justify-between rounded-xl p-5">
        <span className="moderno:opacity-100 moderno:text-[0.9375rem] text-base opacity-90">Total de despesas no período</span>
        <span className="minimal:max-sm:text-xl moderno:text-[1.625rem] moderno:sm:text-[1.625rem] font-dados text-3xl font-bold tabular-nums sm:text-4xl">
          {formatBRL(total)}
        </span>
      </section>

      {expenses.length === 0 ? (
        <div className="bg-muted/40 moderno:rounded-2xl moderno:bg-card moderno:ring-1 moderno:ring-border rounded-xl p-8 text-center">
          <p className="moderno:text-muted-foreground text-base">
            Nenhuma despesa neste período. Use o formulário acima para registrar.
          </p>
        </div>
      ) : (
        <ul className="moderno:gap-0 moderno:divide-y moderno:divide-border moderno:overflow-hidden moderno:rounded-2xl moderno:bg-card moderno:ring-1 moderno:ring-border flex flex-col gap-2">
          {expenses.map((e) => (
            <ExpenseRow key={e.id} expense={e} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ExpenseForm({ defaultDate }: { defaultDate: string }) {
  const [date, setDate] = useState(defaultDate);
  const [category, setCategory] = useState<ExpenseCategory>("insumos");
  const [amountDigits, setAmountDigits] = useState("");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pending, start] = useTransition();

  function submit() {
    setFeedback(null);
    if (digitsToNumber(amountDigits) <= 0) {
      setFeedback({ kind: "error", message: "Informe um valor maior que zero." });
      return;
    }
    const fd = new FormData();
    fd.set("incurred_on", date);
    fd.set("category", category);
    fd.set("amount", digitsToDecimalString(amountDigits));
    if (description.trim()) fd.set("description", description.trim());
    start(async () => {
      const res = await addExpense(fd);
      if (res.ok) {
        setAmountDigits("");
        setDescription("");
        setFeedback({ kind: "success", message: "Despesa registrada." });
      } else {
        setFeedback({ kind: "error", message: res.error });
      }
    });
  }

  return (
    <section className="ring-foreground/10 bg-card minimal:max-sm:p-4 moderno:gap-3 moderno:rounded-2xl moderno:p-4 moderno:ring-border flex flex-col gap-4 rounded-xl p-5 ring-1">
      <h2 className="minimal:max-sm:text-lg moderno:text-[1.0625rem] moderno:font-bold flex items-center gap-2 text-xl font-semibold">
        <Plus aria-hidden="true" className="moderno:size-5 size-6" />
        Registrar despesa
      </h2>
      {feedback ? (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-3 text-base",
            feedback.kind === "success"
              ? "bg-success/10 text-success"
              : "bg-destructive/10 text-destructive",
          )}
        >
          {feedback.kind === "success" ? (
            <CheckCircle2 aria-hidden="true" className="size-5" />
          ) : (
            <AlertCircle aria-hidden="true" className="size-5" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="expense-date" className="moderno:text-sm moderno:font-semibold moderno:text-muted-foreground text-base">
            Data
          </Label>
          <Input
            id="expense-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-base"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expense-category" className="moderno:text-sm moderno:font-semibold moderno:text-muted-foreground text-base">
            Categoria
          </Label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 minimal:max-sm:h-11 minimal:max-sm:text-sm moderno:h-12 moderno:max-sm:h-12 moderno:rounded-[0.75rem] moderno:bg-card moderno:text-base moderno:max-sm:text-base h-14 w-full rounded-lg border px-3 text-base outline-none focus-visible:ring-3"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {EXPENSE_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expense-amount" className="moderno:text-sm moderno:font-semibold moderno:text-muted-foreground text-base">
            Valor
          </Label>
          <Input
            id="expense-amount"
            type="text"
            inputMode="numeric"
            value={amountDigits === "" ? "" : digitsToBRL(amountDigits)}
            onChange={(e) => setAmountDigits(sanitizeDigits(e.target.value))}
            placeholder="R$ 0,00"
            className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-base"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expense-desc" className="moderno:text-sm moderno:font-semibold moderno:text-muted-foreground text-base">
            Descrição (opcional)
          </Label>
          <Input
            id="expense-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: conta de luz"
            className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-base"
            maxLength={280}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={submit}
          disabled={pending}
          aria-busy={pending}
          className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-12 px-6 text-base font-semibold"
        >
          {pending ? "Salvando…" : "Salvar despesa"}
        </Button>
      </div>
    </section>
  );
}

function ExpenseRow({ expense }: { expense: Expense }) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function remove() {
    const fd = new FormData();
    fd.set("id", expense.id);
    start(async () => {
      const res = await deleteExpense(fd);
      if (!res.ok) setFeedback(res.error);
    });
  }

  return (
    <li className="ring-foreground/10 bg-card minimal:max-sm:p-3.5 moderno:gap-3 moderno:rounded-none moderno:bg-transparent moderno:px-4 moderno:py-2.5 moderno:ring-0 flex items-center justify-between gap-3 rounded-xl p-4 ring-1">
      <div className="moderno:gap-0 flex flex-col gap-1">
        <span className="text-foreground moderno:text-[0.9375rem] moderno:font-semibold text-lg font-medium">
          {EXPENSE_CATEGORY_LABELS[expense.category]}
        </span>
        <span className="text-muted-foreground text-sm">
          {formatDateOnly(expense.incurred_on)}
          {expense.description ? ` · ${expense.description}` : ""}
        </span>
        {feedback ? (
          <span className="text-destructive text-sm" role="alert">
            {feedback}
          </span>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-foreground moderno:text-base font-dados text-lg font-semibold tabular-nums">
          {formatBRL(Number(expense.amount))}
        </span>
        <Button
          type="button"
          variant="destructive"
          onClick={remove}
          disabled={pending}
          aria-busy={pending}
          aria-label={`Excluir despesa ${EXPENSE_CATEGORY_LABELS[expense.category]}`}
          className="h-11 w-11 p-0"
        >
          <Trash2 aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </li>
  );
}
