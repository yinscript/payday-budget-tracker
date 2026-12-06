import { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { DEFAULT_CATEGORIES } from "@/lib/categories";

// A brand-new account gets the starter categories once. The in-flight promise is
// shared so two mounts loading at the same moment can't both seed a duplicate set.
let categoriesInFlight = null;

async function loadCategories(scope) {
  if (categoriesInFlight?.scope === scope) return categoriesInFlight.promise;
  const promise = (async () => {
    const page = await base44.entities.Category.list({ sort: "created_date", limit: 100 });
    let cats = page?.items ?? [];
    if (!cats.length) {
      cats = await base44.entities.Category.bulkCreate(
        DEFAULT_CATEGORIES.map((cat) => ({ ...cat, household_id: scope })),
      );
    }
    return cats;
  })();
  categoriesInFlight = { scope, promise };
  try {
    return await promise;
  } finally {
    if (categoriesInFlight?.promise === promise) categoriesInFlight = null;
  }
}

export function useBillsData() {
  const { user, isLoadingAuth } = useAuth();
  const [bills, setBills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const prefs = useMemo(
    () => ({
      pay_schedule: user?.pay_schedule === "biweekly" ? "biweekly" : "semi_monthly",
      pay_anchor: user?.pay_anchor || null,
      currency: user?.currency || "PHP",
      salary: Number(user?.salary) || 0,
    }),
    [user?.pay_schedule, user?.pay_anchor, user?.currency, user?.salary],
  );

  // Everything someone tracks belongs to their household; before they start or
  // join one, that scope is just themselves.
  const scope = user?.household_id || user?.id || null;

  const load = useCallback(async () => {
    const [billPage, cats, incomePage, listPage] = await Promise.all([
      base44.entities.Bill.list({ sort: "due_date", limit: 300 }),
      loadCategories(scope),
      base44.entities.PaydayIncome.list({ sort: "-period_start", limit: 60 }),
      base44.entities.PayList.list({ sort: "pay_date", limit: 100 }),
    ]);

    setBills(billPage?.items ?? []);
    setCategories(cats);
    setIncomes(incomePage?.items ?? []);
    setLists(listPage?.items ?? []);
    setError("");
  }, [scope]);

  useEffect(() => {
    if (isLoadingAuth) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    load()
      .catch(() => {
        if (alive) setError("Couldn't load your bills.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isLoadingAuth, user?.id, scope, load]);

  return { bills, categories, incomes, lists, prefs, loading, error, reload: load };
}