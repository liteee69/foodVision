import { networkInterfaces } from "node:os"

import type { NextConfig } from "next"

const localDevOrigins = Object.values(networkInterfaces())
  .flat()
  .filter(
    (network) =>
      network?.family === "IPv4" &&
      !network.internal &&
      network.address !== "0.0.0.0"
  )
  .map((network) => network!.address)

const nextConfig: NextConfig = {
  allowedDevOrigins: localDevOrigins,
}

export default nextConfig
