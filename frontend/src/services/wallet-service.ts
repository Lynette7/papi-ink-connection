interface WalletAccount {
  address: string
  name: string
  source: string
}

export class WalletService {
  private accounts: WalletAccount[] = []
  private selectedAccount: WalletAccount | null = null

  async getWalletExtensions() {
    const { web3Accounts, web3Enable } = await import('@polkadot/extension-dapp')
    
    const extensions = await web3Enable('Flipper DApp')
    if (extensions.length === 0) {
      throw new Error('No wallet extensions found')
    }

    const accounts = await web3Accounts()
    this.accounts = accounts.map(account => ({
      address: account.address,
      name: account.meta.name || 'Unknown',
      source: account.meta.source
    }))

    return this.accounts
  }

  selectAccount(address: string) {
    this.selectedAccount = this.accounts.find(acc => acc.address === address) || null
    return this.selectedAccount
  }

  getSelectedAccount() {
    return this.selectedAccount
  }
}

export const walletService = new WalletService()
