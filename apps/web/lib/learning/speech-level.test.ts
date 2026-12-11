import { describe, expect, it } from "vitest"

import { speechLevelOf } from "./speech-level"

describe("speechLevelOf", () => {
  it("labels 해요 endings polite", () => {
    expect(speechLevelOf("저는 학생이에요.")).toBe("polite")
    expect(speechLevelOf("같이 갈까요?")).toBe("polite")
    expect(speechLevelOf("맛있죠?")).toBe("polite")
  })

  it("labels 합니다 endings formal", () => {
    expect(speechLevelOf("감사합니다.")).toBe("formal")
    expect(speechLevelOf("회의가 있습니다.")).toBe("formal")
    expect(speechLevelOf("어디에 갑니까?")).toBe("formal")
    expect(speechLevelOf("여기에 앉으십시오.")).toBe("formal")
  })

  it("leaves casual speech, fragments and mixed levels unlabelled", () => {
    expect(speechLevelOf("밥 먹었어?")).toBeUndefined()
    expect(speechLevelOf("비가 오니까")).toBeUndefined()
    expect(speechLevelOf("학교")).toBeUndefined()
    expect(speechLevelOf("안녕하세요. 반갑습니다.")).toBeUndefined()
    expect(speechLevelOf(undefined)).toBeUndefined()
    expect(speechLevelOf("hello")).toBeUndefined()
  })

  it("labels several sentences that share one level", () => {
    expect(speechLevelOf("안녕하세요. 만나서 반가워요.")).toBe("polite")
  })
})
