export type GoalStatus = "active" | "paused" | "completed" | "cancelled"

export interface GoalState {
  readonly id: string
  readonly sessionID: string
  readonly text: string
  status: GoalStatus
  readonly turnBudget: number
  turnCount: number
  readonly createdAt: number
  completedAt?: number
}

const goals = new Map<string, GoalState>()

export function setGoal(sessionID: string, text: string, budget: number = 20): GoalState {
  const existing = goals.get(sessionID)
  if (existing) {
    existing.text = text
    existing.status = "active"
    existing.turnBudget = budget
    existing.turnCount = 0
    return existing
  }
  const goal: GoalState = {
    id: sessionID,
    sessionID,
    text,
    status: "active",
    turnBudget: budget,
    turnCount: 0,
    createdAt: Date.now(),
  }
  goals.set(sessionID, goal)
  return goal
}

export function getGoal(sessionID: string): GoalState | undefined {
  return goals.get(sessionID)
}

export function clearGoal(sessionID: string): void {
  goals.delete(sessionID)
}

export function countTurn(sessionID: string): boolean {
  const goal = goals.get(sessionID)
  if (!goal || goal.status !== "active") return true
  goal.turnCount++
  return goal.turnCount <= goal.turnBudget
}