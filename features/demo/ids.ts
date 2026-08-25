import { v5 as uuidV5 } from "uuid"

const DEMO_NAMESPACE = uuidV5("foodvision.demo", uuidV5.URL)

export function createDemoId(value: string) {
  return uuidV5(value, DEMO_NAMESPACE)
}
