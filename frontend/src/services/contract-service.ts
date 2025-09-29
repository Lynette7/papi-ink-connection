import { flipperSdk } from '../lib/papi-config'
import { 
  getInjectedExtensions, 
  connectInjectedExtension 
} from '@polkadot-api/pjs-signer'

const FLIPPER_CONTRACT_ADDRESS = "0x5f7DE199D70919a14BE72B6D1a8D8545F502A8A5"

// Get the specific instance of the deployed contract
const flipperContract = flipperSdk.getContract(FLIPPER_CONTRACT_ADDRESS)

/**
 * Result type for sendFlip function
 */
export interface FlipResult {
  success: boolean
  hash?: string
  error?: string
}

/**
 * Type guard to check if an object has dispatch error properties
 */
interface DispatchError {
  ok: boolean
  dispatchError?: unknown
}

function isDispatchError(value: unknown): value is DispatchError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ok' in value &&
    typeof (value as Record<string, unknown>).ok === 'boolean'
  )
}

/**
 * Executes a read-only query to get the current value of the Flipper contract.
 * @param originAddress The address used for gas calculation (does not sign anything).
 * @returns The boolean state of the flipper.
 */
export async function queryGet(originAddress: string): Promise<boolean | null> {
  const result = await flipperContract.query("get", {
    origin: originAddress, 
    data: {},
  })

  if (result.success) {
    return result.value.response as boolean
  }
  
  console.error("Query failed:", result.value)
  return null
}

/**
 * Sends a signed transaction to flip the state.
 * @param accountAddress The SS58 address of the account to sign with.
 */
export async function sendFlip(accountAddress: string): Promise<FlipResult> {
  try {
    const extensions = getInjectedExtensions()
    
    if (extensions.length === 0) {
      return {
        success: false,
        error: "No wallet extension found"
      }
    }
    
    const extension = await connectInjectedExtension(extensions[0])
    
    const accounts = extension.getAccounts()
    
    const account = accounts.find(acc => acc.address === accountAddress)
    
    if (!account) {
      return {
        success: false,
        error: `Account ${accountAddress} not found in extension`
      }
    }
    
    const signer = account.polkadotSigner
    
    const flipTx = flipperContract.send("flip", {
      origin: accountAddress,
      data: {},
    })

    return new Promise<FlipResult>((resolve) => {
      const subscription = flipTx.signSubmitAndWatch(signer).subscribe({
        next: (event) => {
          console.log("Transaction event:", event)
          
          if (event.type === "finalized") {
            console.log("Flip successful! Block hash:", event.block.hash)
            subscription.unsubscribe()
            resolve({
              success: true,
              hash: event.block.hash
            })
          }
          
          if (event.type === "txBestBlocksState") {
            const found = event.found
            if (isDispatchError(found) && found.ok === false) {
              console.error("Transaction failed:", found.dispatchError)
              subscription.unsubscribe()
              resolve({
                success: false,
                error: `Transaction dispatch failed: ${JSON.stringify(found.dispatchError)}`
              })
            }
          }
        },
        error: (error) => {
          console.error("Transaction error:", error)
          subscription.unsubscribe()
          resolve({
            success: false,
            error: error instanceof Error ? error.message : String(error)
          })
        },
      })
    })
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }
  }
}