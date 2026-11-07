let _cb: (() => void) | null = null

const logoutSignal = {
  register: (fn: () => void) => { _cb = fn },
  fire: () => { _cb?.() },
}

export default logoutSignal
