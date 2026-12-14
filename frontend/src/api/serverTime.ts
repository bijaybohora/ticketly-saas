/** Server time minus browser time, learned from the `Date` header of API responses (http mode). */
let offsetMs = 0
export const setServerOffset = (serverEpochMs: number) => {
  offsetMs = serverEpochMs - Date.now()
}
export const getServerOffset = () => offsetMs
