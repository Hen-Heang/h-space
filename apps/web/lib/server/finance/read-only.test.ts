import { describe, expect, it } from "vitest"
import { isBlockedFinanceWrite, isFinanceReadOnly } from "./read-only"

describe("isFinanceReadOnly", () => {
  it("is on only for exactly 'true'", () => {
    expect(isFinanceReadOnly({ FINANCE_READ_ONLY: "true" })).toBe(true)
    expect(isFinanceReadOnly({ FINANCE_READ_ONLY: " true " })).toBe(true)
    expect(isFinanceReadOnly({})).toBe(false)
    expect(isFinanceReadOnly({ FINANCE_READ_ONLY: "" })).toBe(false)
    expect(isFinanceReadOnly({ FINANCE_READ_ONLY: "false" })).toBe(false)
    expect(isFinanceReadOnly({ FINANCE_READ_ONLY: "1" })).toBe(false)
  })
})

describe("isBlockedFinanceWrite", () => {
  const frozen = { FINANCE_READ_ONLY: "true" }

  it("blocks every changing method while frozen", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "post"]) {
      expect(isBlockedFinanceWrite(method, frozen)).toBe(true)
    }
  })

  it("keeps reads open while frozen", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      expect(isBlockedFinanceWrite(method, frozen)).toBe(false)
    }
  })

  it("blocks nothing when not frozen", () => {
    expect(isBlockedFinanceWrite("POST", {})).toBe(false)
    expect(isBlockedFinanceWrite("DELETE", { FINANCE_READ_ONLY: "no" })).toBe(false)
  })
})
