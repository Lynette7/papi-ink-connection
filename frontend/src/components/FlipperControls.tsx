import React, { useState, useEffect, useCallback } from 'react'
import { queryGet, sendFlip } from '../services/contract-service'

interface Props {
  account: string | null
}

export const FlipperControls: React.FC<Props> = ({ account }) => {
  const [value, setValue] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [txStatus, setTxStatus] = useState<string>('')

  const fetchValue = useCallback(async () => {
    if (!account) return
    
    setIsLoading(true)
    try {
      const currentValue = await queryGet(account)
      setValue(currentValue)
    } catch (error) {
      console.error('Failed to fetch value:', error)
    } finally {
      setIsLoading(false)
    }
  }, [account])

  const handleFlip = async () => {
    if (!account) return
    
    setTxStatus('Submitting transaction...')
    
    const result = await sendFlip(account)
    
    if (result.success) {
      setTxStatus(`Transaction successful! Hash: ${result.hash}`)
      setTimeout(fetchValue, 2000)
    } else {
      setTxStatus(`Transaction failed: ${result.error}`)
    }
    
    setTimeout(() => setTxStatus(''), 5000)
  }

  useEffect(() => {
    fetchValue()
  }, [fetchValue])

  if (!account) {
    return <div>Please connect your wallet to interact with the contract</div>
  }

  return (
    <div className="flipper-controls">
      <h2>Flipper Contract</h2>
      
      <div className="state-display">
        <h3>Current State: {isLoading ? 'Loading...' : value ? 'ON' : 'OFF'}</h3>
      </div>

      <div className="controls">
        <button onClick={fetchValue} disabled={isLoading}>
          Refresh State
        </button>
        <button onClick={handleFlip} disabled={isLoading}>
          Flip State
        </button>
      </div>

      {txStatus && (
        <div className="status-message">
          {txStatus}
        </div>
      )}
    </div>
  )
}