import React, { useState } from 'react'
import { walletService } from '../services/wallet-service'

interface Props {
  onAccountChange: (address: string | null) => void
}

export const WalletConnection: React.FC<Props> = ({ onAccountChange }) => {
  const [isConnected, setIsConnected] = useState(false)
  interface WalletAccount {
    address: string
  }
  const [accounts, setAccounts] = useState<WalletAccount[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)

  const connectWallet = async () => {
    try {
      const walletAccounts = await walletService.getWalletExtensions()
      setAccounts(walletAccounts)
      
      if (walletAccounts.length > 0) {
        const account = walletAccounts[0]
        walletService.selectAccount(account.address)
        setSelectedAccount(account.address)
        setIsConnected(true)
        onAccountChange(account.address)
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error)
    }
  }

  const handleAccountSelect = (address: string) => {
    walletService.selectAccount(address)
    setSelectedAccount(address)
    onAccountChange(address)
  }

  return (
    <div className="wallet-connection">
      {!isConnected ? (
        <button onClick={connectWallet} className="connect-button">
          Connect Wallet
        </button>
      ) : (
        <div className="wallet-info">
          <select 
            value={selectedAccount || ''} 
            onChange={(e) => handleAccountSelect(e.target.value)}
          >
            {accounts.map((account) => (
              <option key={account.address} value={account.address}>
                {account.address.slice(0, 8)}...{account.address.slice(-6)}
              </option>
            ))}
          </select>
          <button onClick={() => {
            setIsConnected(false)
            setSelectedAccount(null)
            setAccounts([])
            onAccountChange(null)
          }}>
            Disconnect
          </button>
        </div>
      )}
    </div>
  )
}