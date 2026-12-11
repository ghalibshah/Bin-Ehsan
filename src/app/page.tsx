"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { IntroAnimation } from "@/components/intro/IntroAnimation"
import { BuildingSelector } from "@/components/intro/BuildingSelector"
import { Header } from "@/components/layout/Header"
import { Sidebar, NavItem } from "@/components/layout/Sidebar"
import { SummaryCards } from "@/components/dashboard/SummaryCards"
import { CategoryBreakdownChart } from "@/components/dashboard/CategoryBreakdownChart"
import { ExpenseList } from "@/components/expenses/ExpenseList"
import { AddExpenseModal } from "@/components/expenses/AddExpenseModal"
import { RentalDashboard } from "@/components/rental/RentalDashboard"
import { SettingsPage } from "@/components/settings/SettingsPage"
import { IncomeSummaryCards } from "@/components/income/IncomeSummaryCards"
import { IncomeBreakdownChart } from "@/components/income/IncomeBreakdownChart"
import { IncomeList } from "@/components/income/IncomeList"
import { AddIncomeModal } from "@/components/income/AddIncomeModal"
import { IncomeTypeManager } from "@/components/income/IncomeTypeManager"
import { ProfitOverviewCards } from "@/components/income/ProfitOverviewCards"
import { ProfitDistributionCard } from "@/components/income/ProfitDistributionCard"
import { ExpenseTrendChart } from "@/components/dashboard/ExpenseTrendChart"
import { Button } from "@/components/ui/button"
import {
  createExpense,
  createExpenseType,
  createFlat,
  createIncome,
  createIncomeType,
  deleteExpenseType,
  deleteFlat,
  deleteIncomeType,
  errorMessage,
  fetchBuildings,
  fetchExpenseSummary,
  fetchExpenseTypes,
  fetchExpenses,
  fetchFlats,
  fetchIncomeSummary,
  fetchIncomeTypes,
  fetchIncomes,
  fetchLookups,
  fetchProfit,
  fetchRentPayments,
  fetchRentalSummary,
  recordRentPayment,
  updateFlat,
} from "@/lib/api"
import { formatShortDate } from "@/lib/utils"
import type { Building, Lookups, ProfitOverview } from "@/types/building"
import type { EntrySummary, Page, TrendPoint } from "@/types/common"
import type { Expense, ExpenseInput, ExpenseType } from "@/types/expense"
import type { Income, IncomeInput, IncomeType } from "@/types/income"
import type { Flat, FlatInput, RentPayment, RentPaymentInput, RentalSummary } from "@/types/rental"
import { AlertCircle, Loader2, Plus, RefreshCw, X } from "lucide-react"

type AppState = 'intro' | 'select' | 'dashboard'

/** How many of the latest expenses and incomes are listed. Totals always cover everything. */
const LIST_LIMIT = 100

/** Everything shown for one building. All of it is loaded from the backend. */
interface BuildingData {
  expenseTypes: ExpenseType[]
  incomeTypes: IncomeType[]
  expenses: Page<Expense>
  incomes: Page<Income>
  expenseSummary: EntrySummary
  incomeSummary: EntrySummary
  flats: Flat[]
  rentPayments: RentPayment[]
  rentalSummary: RentalSummary
  profit: ProfitOverview
}

type DataKey = keyof BuildingData

const LOADERS: { [K in DataKey]: (buildingId: string) => Promise<BuildingData[K]> } = {
  expenseTypes: fetchExpenseTypes,
  incomeTypes: fetchIncomeTypes,
  expenses: (buildingId) => fetchExpenses(buildingId, { limit: LIST_LIMIT }),
  incomes: (buildingId) => fetchIncomes(buildingId, { limit: LIST_LIMIT }),
  expenseSummary: fetchExpenseSummary,
  incomeSummary: fetchIncomeSummary,
  flats: fetchFlats,
  rentPayments: (buildingId) => fetchRentPayments(buildingId),
  rentalSummary: fetchRentalSummary,
  profit: fetchProfit,
}

const ALL_KEYS = Object.keys(LOADERS) as DataKey[]

// What has to be reloaded after each kind of change.
const AFTER_EXPENSE_CHANGE: DataKey[] = ['expenses', 'expenseSummary', 'profit']
const AFTER_INCOME_CHANGE: DataKey[] = ['incomes', 'incomeSummary', 'profit']
const AFTER_FLAT_CHANGE: DataKey[] = ['flats', 'rentalSummary']
const AFTER_RENT_CHANGE: DataKey[] = ['flats', 'rentPayments', 'rentalSummary', ...AFTER_INCOME_CHANGE]

async function loadKeys(buildingId: string, keys: DataKey[]): Promise<Partial<BuildingData>> {
  const values = await Promise.all(keys.map((key) => LOADERS[key](buildingId)))
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Partial<BuildingData>
}

const REFRESH_FAILED =
  "Your change was saved, but the page could not load the latest data. Press Refresh to try again."

const withFormattedDate = (trend: TrendPoint[]) =>
  trend.map((point) => ({ ...point, formattedDate: formatShortDate(point.date) }))

export default function App() {
  const [appState, setAppState] = useState<AppState>('intro')
  const [activeNav, setActiveNav] = useState<NavItem>('expenses')

  // Buildings, payment methods and flat types.
  const [buildings, setBuildings] = useState<Building[]>([])
  const [lookups, setLookups] = useState<Lookups | null>(null)
  const [isLoadingBuildings, setIsLoadingBuildings] = useState(true)
  const [buildingsError, setBuildingsError] = useState<string | null>(null)

  // The selected building and its data.
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null)
  const [data, setData] = useState<BuildingData | null>(null)
  const [dataError, setDataError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isAddIncomeOpen, setIsAddIncomeOpen] = useState(false)

  // Guards against responses that arrive after the user moved on.
  const activeBuildingRef = useRef<string | null>(null)
  const buildingsRequestRef = useRef(0)
  const requestCounterRef = useRef(0)
  const latestRequestRef = useRef<Partial<Record<DataKey, number>>>({})

  const selectedBuilding = buildings.find((building) => building.id === selectedBuildingId) ?? null

  const loadBuildings = useCallback(async (options?: { background?: boolean }) => {
    const requestId = ++buildingsRequestRef.current
    if (!options?.background) {
      setIsLoadingBuildings(true)
      setBuildingsError(null)
    }
    try {
      const [buildingList, lookupData] = await Promise.all([fetchBuildings(), fetchLookups()])
      if (buildingsRequestRef.current !== requestId) return
      setBuildings(buildingList)
      setLookups(lookupData)
      setBuildingsError(null)
    } catch (error) {
      if (buildingsRequestRef.current !== requestId) return
      // A background reload only updates the flat counts; the list already shown stays usable.
      if (!options?.background) setBuildingsError(errorMessage(error))
    } finally {
      if (buildingsRequestRef.current === requestId && !options?.background) {
        setIsLoadingBuildings(false)
      }
    }
  }, [])

  useEffect(() => {
    loadBuildings()
  }, [loadBuildings])

  /**
   * Reloads parts of the selected building's data. Returns false when the
   * reload failed. Never throws, so a failed reload is not mistaken for a
   * failed save.
   */
  const reload = useCallback(async (keys: DataKey[]): Promise<boolean> => {
    const buildingId = activeBuildingRef.current
    if (!buildingId) return true

    const requestId = ++requestCounterRef.current
    keys.forEach((key) => {
      latestRequestRef.current[key] = requestId
    })

    try {
      const loaded = await loadKeys(buildingId, keys)
      if (activeBuildingRef.current !== buildingId) return true

      // Skip anything a newer request is already loading.
      const fresh: Partial<BuildingData> = {}
      keys.forEach((key) => {
        if (latestRequestRef.current[key] === requestId) Object.assign(fresh, { [key]: loaded[key] })
      })
      setData((previous) => (previous ? { ...previous, ...fresh } : previous))
      return true
    } catch {
      return activeBuildingRef.current !== buildingId
    }
  }, [])

  /** Reloads after a successful save and tells the user if that reload failed. */
  const reloadAfterSave = useCallback(async (keys: DataKey[]) => {
    const succeeded = await reload(keys)
    setNotice(succeeded ? null : REFRESH_FAILED)
  }, [reload])

  const loadBuilding = useCallback(async (buildingId: string) => {
    activeBuildingRef.current = buildingId
    const requestId = ++requestCounterRef.current
    ALL_KEYS.forEach((key) => {
      latestRequestRef.current[key] = requestId
    })
    setData(null)
    setDataError(null)
    setNotice(null)

    try {
      const loaded = await loadKeys(buildingId, ALL_KEYS)
      if (activeBuildingRef.current !== buildingId || latestRequestRef.current.profit !== requestId) return
      setData(loaded as BuildingData)
    } catch (error) {
      if (activeBuildingRef.current !== buildingId) return
      setDataError(errorMessage(error))
    }
  }, [])

  const handleIntroComplete = useCallback(() => {
    setAppState('select')
  }, [])

  const handleBuildingSelect = useCallback((building: Building) => {
    setSelectedBuildingId(building.id)
    setActiveNav('expenses')
    setAppState('dashboard')
    loadBuilding(building.id)
  }, [loadBuilding])

  const handleSwitchBuilding = useCallback(() => {
    activeBuildingRef.current = null
    setIsAddModalOpen(false)
    setIsAddIncomeOpen(false)
    setAppState('select')
    // Pick up flat counts that changed while working in the building.
    loadBuildings({ background: true })
  }, [loadBuildings])

  const handleNavigation = useCallback((item: NavItem) => {
    setActiveNav(item)
  }, [])

  // Each handler below throws when saving fails, so the form that called it
  // can show the error and keep what was typed.

  const handleAddExpense = async (input: ExpenseInput) => {
    if (!selectedBuildingId) return
    await createExpense(selectedBuildingId, input)
    await reloadAfterSave(AFTER_EXPENSE_CHANGE)
  }

  const handleAddIncome = async (input: IncomeInput) => {
    if (!selectedBuildingId) return
    await createIncome(selectedBuildingId, input)
    await reloadAfterSave(AFTER_INCOME_CHANGE)
  }

  const handleAddExpenseType = async (label: string) => {
    if (!selectedBuildingId) return
    await createExpenseType(selectedBuildingId, { label })
    await reloadAfterSave(['expenseTypes'])
  }

  const handleRemoveExpenseType = async (typeId: string) => {
    await deleteExpenseType(typeId)
    await reloadAfterSave(['expenseTypes'])
  }

  const handleAddIncomeType = async (label: string) => {
    if (!selectedBuildingId) return
    await createIncomeType(selectedBuildingId, { label })
    await reloadAfterSave(['incomeTypes'])
  }

  const handleRemoveIncomeType = async (typeId: string) => {
    await deleteIncomeType(typeId)
    await reloadAfterSave(['incomeTypes'])
  }

  const handleAddFlat = async (input: FlatInput) => {
    if (!selectedBuildingId) return
    await createFlat(selectedBuildingId, input)
    await reloadAfterSave(AFTER_FLAT_CHANGE)
  }

  const handleRemoveFlat = async (flatId: string) => {
    await deleteFlat(flatId)
    await reloadAfterSave(AFTER_FLAT_CHANGE)
  }

  const handleEditFlat = async (flatId: string, input: FlatInput) => {
    await updateFlat(flatId, input)
    await reloadAfterSave(AFTER_FLAT_CHANGE)
  }

  const handleRecordPayment = async (flatId: string, month: string, input: RentPaymentInput) => {
    await recordRentPayment(flatId, month, input)
    // Money received as rent also appears under Income.
    await reloadAfterSave(AFTER_RENT_CHANGE)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    const succeeded = await reload(ALL_KEYS)
    setNotice(succeeded ? null : "Could not load the latest data. Check your connection and press Refresh again.")
    setIsRefreshing(false)
  }

  // Show intro animation
  if (appState === 'intro') {
    return <IntroAnimation onComplete={handleIntroComplete} />
  }

  // Show building selector
  if (appState === 'select' || !selectedBuilding) {
    return (
      <BuildingSelector
        buildings={buildings}
        isLoading={isLoadingBuildings}
        error={buildingsError}
        onRetry={() => loadBuildings()}
        onSelect={handleBuildingSelect}
      />
    )
  }

  const getPageTitle = () => {
    switch (activeNav) {
      case 'income': return 'Income'
      case 'expenses': return 'General Expenses'
      case 'rental': return 'Rental Management'
      case 'settings': return 'Settings'
    }
  }

  const getPageDescription = () => {
    switch (activeNav) {
      case 'income': return `Record money received for ${selectedBuilding.name}`
      case 'expenses': return `Track and manage ${selectedBuilding.name} expenses`
      case 'rental': return `Manage flats and rent collection for ${selectedBuilding.name}`
      case 'settings': return `Configure ${selectedBuilding.name} settings`
    }
  }

  const paymentMethods = lookups?.paymentMethods ?? []
  const flatTypes = lookups?.flatTypes ?? []

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header 
        building={selectedBuilding} 
        onSwitchBuilding={handleSwitchBuilding} 
      />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar 
          activeItem={activeNav}
          onNavigate={handleNavigation}
          buildingName={selectedBuilding.name}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="px-6 sm:px-8 lg:px-10 py-5">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <div>
                <h2 className="text-xl lg:text-2xl font-bold text-foreground tracking-tight">
                  {getPageTitle()}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {getPageDescription()}
                </p>
              </div>
              
              {data && (activeNav === 'expenses' || activeNav === 'income') && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="h-8 text-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                  {activeNav === 'expenses' ? (
                    <Button
                      size="sm"
                      onClick={() => setIsAddModalOpen(true)}
                      className="h-8 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      Add Expense
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => setIsAddIncomeOpen(true)}
                      className="h-8 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      Add income
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Shown when a change was saved but the page could not be reloaded */}
            {notice && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-lg border border-border bg-[hsl(36,36%,94%)] px-3 py-2 text-xs text-[hsl(32,36%,28%)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-px" />
                <p className="flex-1">{notice}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="h-6 px-2 text-[11px]"
                >
                  Refresh
                </Button>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss"
                  className="rounded-sm hover:opacity-70"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Loading and error states for the building's data */}
            {!data && !dataError && (
              <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin mb-3" />
                <p className="text-sm">Loading {selectedBuilding.name}...</p>
              </div>
            )}

            {!data && dataError && (
              <div role="alert" className="flex flex-col items-center justify-center py-24 text-center">
                <AlertCircle className="h-7 w-7 text-destructive mb-3" />
                <p className="text-sm font-medium text-foreground">
                  Could not load {selectedBuilding.name}
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">{dataError}</p>
                <Button
                  size="sm"
                  onClick={() => loadBuilding(selectedBuilding.id)}
                  className="h-8 text-xs mt-4"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Try again
                </Button>
              </div>
            )}

            {/* Content based on active nav */}
            {data && activeNav === 'income' && (
              <div className="space-y-5">
                <IncomeSummaryCards
                  totalCurrentMonth={data.incomeSummary.totalCurrentMonth}
                  totalTransactions={data.incomeSummary.totalTransactions}
                  highestTypeLabel={data.incomeSummary.highestType?.label ?? "No income this month"}
                  highestTypeAmount={data.incomeSummary.highestType?.amount ?? 0}
                  averageMonthly={data.incomeSummary.averageMonthly}
                />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <ExpenseTrendChart
                    data={withFormattedDate(data.incomeSummary.trend)}
                    title="Income trend"
                    gradientId="incomeGradient"
                  />
                  <IncomeBreakdownChart data={data.incomeSummary.breakdown} />
                </div>
                <ProfitOverviewCards
                  monthlyIncome={data.profit.monthlyIncome}
                  monthlyExpense={data.profit.monthlyExpense}
                  monthlyProfit={data.profit.monthlyProfit}
                  totalProfit={data.profit.totalProfit}
                />
                <ProfitDistributionCard
                  monthlyProfit={data.profit.monthlyProfit}
                  distribution={data.profit.distribution}
                />
                <IncomeTypeManager
                  types={data.incomeTypes}
                  onAdd={handleAddIncomeType}
                  onRemove={handleRemoveIncomeType}
                />
                <IncomeList incomes={data.incomes.data} types={data.incomeTypes} />
                <ListLimitNote shown={data.incomes.data.length} total={data.incomes.total} what="income entries" />
              </div>
            )}

            {data && activeNav === 'expenses' && (
              <div className="space-y-5">
                <SummaryCards
                  totalCurrentMonth={data.expenseSummary.totalCurrentMonth}
                  totalTransactions={data.expenseSummary.totalTransactions}
                  highestType={data.expenseSummary.highestType}
                  averageMonthly={data.expenseSummary.averageMonthly}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <ExpenseTrendChart data={withFormattedDate(data.expenseSummary.trend)} />
                  <CategoryBreakdownChart data={data.expenseSummary.breakdown} />
                </div>

                <ExpenseList expenses={data.expenses.data} types={data.expenseTypes} />
                <ListLimitNote shown={data.expenses.data.length} total={data.expenses.total} what="expenses" />
              </div>
            )}

            {data && activeNav === 'rental' && (
              <RentalDashboard 
                summary={data.rentalSummary}
                flats={data.flats}
                rentPayments={data.rentPayments}
                paymentMethods={paymentMethods}
                flatTypes={flatTypes}
                onRecordPayment={handleRecordPayment}
                onEditFlat={handleEditFlat}
              />
            )}

            {data && activeNav === 'settings' && (
              <SettingsPage
                flats={data.flats}
                flatTypes={flatTypes}
                expenseTypes={data.expenseTypes}
                incomeTypes={data.incomeTypes}
                onAddExpenseType={handleAddExpenseType}
                onRemoveExpenseType={handleRemoveExpenseType}
                onAddIncomeType={handleAddIncomeType}
                onRemoveIncomeType={handleRemoveIncomeType}
                onAddFlat={handleAddFlat}
                onRemoveFlat={handleRemoveFlat}
                onEditFlat={handleEditFlat}
              />
            )}
          </div>
        </main>
      </div>

      {data && (
        <>
          {/* Add Expense Modal */}
          <AddExpenseModal
            open={isAddModalOpen}
            onOpenChange={setIsAddModalOpen}
            types={data.expenseTypes}
            paymentMethods={paymentMethods}
            onSubmit={handleAddExpense}
          />
          <AddIncomeModal
            open={isAddIncomeOpen}
            onOpenChange={setIsAddIncomeOpen}
            types={data.incomeTypes}
            paymentMethods={paymentMethods}
            onSubmit={handleAddIncome}
          />
        </>
      )}
    </div>
  )
}

/** Says so when the list shows only the latest entries. Totals above always cover everything. */
function ListLimitNote({ shown, total, what }: { shown: number; total: number; what: string }) {
  if (total <= shown) return null
  return (
    <p className="text-xs text-muted-foreground text-center">
      Showing the latest {shown} of {total} {what}. Totals and charts include all of them.
    </p>
  )
}
