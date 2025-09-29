import { useState, useEffect, useCallback } from 'react';
import { AlertCircle, Wallet, RefreshCw, Power, PowerOff, Zap, CheckCircle } from 'lucide-react';
import { queryGet, sendFlip } from './services/contract-service';
import { walletService } from './services/wallet-service';

const customStyles = `
  @keyframes glow {
    0% { filter: blur(40px) opacity(0.5); }
    50% { filter: blur(50px) opacity(0.7); }
    100% { filter: blur(40px) opacity(0.5); }
  }
  .bg-glow-purple {
    background: radial-gradient(circle at top left, rgba(168, 85, 247, 0.4), transparent 50%);
  }
  .bg-glow-pink {
    background: radial-gradient(circle at bottom right, rgba(236, 72, 153, 0.4), transparent 50%);
  }
  .card-shadow {
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.03);
  }
`;

interface TransactionStatus {
  status: 'idle' | 'pending' | 'success' | 'error';
  message?: string;
  hash?: string;
}

function WalletConnection({ onAccountChange }: { onAccountChange: (account: string | null) => void }) {
  const [isConnected, setIsConnected] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      const walletAccounts = await walletService.getWalletExtensions();
      
      if (walletAccounts.length > 0) {
        const account = walletAccounts[0];
        walletService.selectAccount(account.address);
        setSelectedAccount(account.address);
        setIsConnected(true);
        onAccountChange(account.address);
      } else {
        setError('No accounts found in wallet extension');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to connect wallet';
      setError(errorMessage);
      console.error('Failed to connect wallet:', err);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setSelectedAccount(null);
    setIsConnected(false);
    setError(null);
    onAccountChange(null);
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  };

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-3xl card-shadow border border-gray-100 p-8 mb-8 transition-all hover:shadow-lg">
      <div className="flex items-center justify-between mb-6 border-b pb-4 border-gray-100">
        <h2 className="text-2xl font-extrabold flex items-center bg-gradient-to-r from-purple-700 to-pink-700 bg-clip-text text-transparent">
          <Wallet className="mr-3 text-purple-600" size={28} />
          Wallet Connection
        </h2>
        {isConnected && (
          <div className="flex items-center gap-2 bg-green-100/70 border border-green-300 px-4 py-1.5 rounded-full">
            <div className="w-2.5 h-2.5 bg-green-600 rounded-full animate-pulse"></div>
            <span className="text-sm font-bold text-green-800">Connected</span>
          </div>
        )}
      </div>
      
      {!isConnected ? (
        <div>
          <button
            onClick={connectWallet}
            disabled={isConnecting}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 text-white px-6 py-3.5 rounded-xl font-bold text-lg flex items-center justify-center transition-all transform hover:scale-[1.01] active:scale-[0.99] shadow-lg hover:shadow-xl"
          >
            {isConnecting ? (
              <>
                <RefreshCw className="animate-spin mr-2" size={20} />
                Connecting...
              </>
            ) : (
              <>
                <Wallet className="mr-2" size={20} />
                Connect Wallet
              </>
            )}
          </button>
          
          {error && (
            <div className="mt-4 p-4 bg-red-100 border-2 border-red-300 text-red-800 rounded-xl flex items-start text-sm font-medium animate-in slide-in-from-top shadow-md">
              <AlertCircle className="mr-3 mt-0.5 flex-shrink-0 text-red-600" size={20} />
              <p>{error}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200/50">
            <p className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">Selected Account</p>
            <p className="font-mono text-base text-gray-800 bg-white px-3 py-2 rounded-lg shadow-inner border border-gray-200 overflow-hidden break-all">
              {truncateAddress(selectedAccount!)}
            </p>
          </div>
          <button
            onClick={disconnectWallet}
            className="w-full bg-gray-100 hover:bg-red-100 text-gray-700 hover:text-red-700 px-4 py-2.5 rounded-xl text-base font-semibold transition-all border border-gray-200 hover:border-red-300"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}

function FlipperControls({ account }: { account: string | null }) {
  const [value, setValue] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<TransactionStatus>({ status: 'idle' });
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchValue = useCallback(async () => {
    if (!account) return;
    
    setIsLoading(true);
    try {
      const currentValue = await queryGet(account);
      if (currentValue !== null) {
        setValue(currentValue);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Failed to fetch value:', error);
      setTxStatus({
        status: 'error',
        message: 'Failed to query contract state'
      });
      setTimeout(() => setTxStatus({ status: 'idle' }), 5000);
    } finally {
      setIsLoading(false);
    }
  }, [account]);

  const handleFlip = async () => {
    if (!account) return;
    
    setTxStatus({ status: 'pending', message: 'Submitting transaction...' });
    
    try {
      const result = await sendFlip(account);
      
      if (result.success) {
        setTxStatus({ 
          status: 'success', 
          message: 'Transaction successful! State flipped.',
          hash: result.hash
        });
        
        setTimeout(fetchValue, 2000);
      } else {
        setTxStatus({ 
          status: 'error', 
          message: result.error || 'Transaction failed. Please try again.' 
        });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Network error. Please check your connection.';
      setTxStatus({ 
        status: 'error', 
        message: errorMessage
      });
      console.error('Transaction failed:', err);
    }
    
    setTimeout(() => setTxStatus({ status: 'idle' }), 8000);
  };

  useEffect(() => {
    if (account) {
      fetchValue();
    } else {
      setValue(null);
      setLastUpdated(null);
    }
  }, [account, fetchValue]);

  if (!account) {
    return (
      <div className="bg-white/80 backdrop-blur-md rounded-3xl card-shadow p-12 text-center border-2 border-dashed border-purple-200">
        <Wallet className="mx-auto mb-6 text-purple-400" size={72} />
        <p className="text-gray-600 text-xl font-semibold">Please connect your wallet to interact with the Flipper contract.</p>
      </div>
    );
  }

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-3xl card-shadow border border-gray-100 p-8 transition-all hover:shadow-lg">
      <h2 className="text-2xl font-extrabold mb-8 bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent border-b pb-4 border-gray-100">
        Flipper Contract Interaction
      </h2>
      
      {/* Contract State Display */}
      <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl p-10 mb-8 text-center border border-gray-200 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-40 h-40 bg-purple-500 rounded-full blur-3xl opacity-30"></div>
          <div className="absolute bottom-0 right-0 w-40 h-40 bg-pink-500 rounded-full blur-3xl opacity-30"></div>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-center mb-6">
            {/* State Icon */}
            {value === null ? (
              <div className="w-28 h-28 bg-gray-300 rounded-full flex items-center justify-center animate-pulse border-4 border-gray-400">
                <span className="text-gray-600 text-5xl font-bold">?</span>
              </div>
            ) : value ? (
              <div className="relative animate-in zoom-in duration-500">
                <div className="absolute inset-0 bg-green-500 rounded-full blur-3xl opacity-60"></div>
                <div className="relative w-28 h-28 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center shadow-2xl border-6 border-green-300 transition-transform hover:scale-[1.05]">
                  <Power className="text-white drop-shadow-lg" size={56} />
                </div>
              </div>
            ) : (
              <div className="relative animate-in zoom-in duration-500">
                <div className="absolute inset-0 bg-red-500 rounded-full blur-3xl opacity-50"></div>
                <div className="relative w-28 h-28 bg-gradient-to-br from-red-500 to-red-700 rounded-full flex items-center justify-center shadow-2xl border-6 border-red-300 transition-transform hover:scale-[1.05]">
                  <PowerOff className="text-white drop-shadow-lg" size={56} />
                </div>
              </div>
            )}
          </div>
          
          <h3 className="text-6xl font-black mb-4">
            {isLoading ? (
              <span className="text-gray-500 animate-pulse">Loading...</span>
            ) : value === null ? (
              <span className="text-gray-500">Unknown</span>
            ) : value ? (
              <span className="text-green-600 drop-shadow-lg">ON</span>
            ) : (
              <span className="text-red-600 drop-shadow-lg">OFF</span>
            )}
          </h3>
          
          <p className="text-sm text-gray-700 font-bold uppercase tracking-widest mb-3">Contract State</p>
          
          {lastUpdated && (
            <p className="text-xs text-gray-500 font-mono">
              Last Updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button
          onClick={fetchValue}
          disabled={isLoading || txStatus.status === 'pending'}
          // Refresh Button Style
          className="bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed text-gray-800 px-5 py-3.5 rounded-xl flex items-center justify-center transition-all font-bold shadow-md hover:shadow-lg transform hover:scale-[1.01] active:scale-[0.99]"
        >
          {isLoading ? (
            <>
              <RefreshCw className="animate-spin mr-2" size={18} />
              Refreshing...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2" size={18} />
              Refresh State
            </>
          )}
        </button>
        
        <button
          onClick={handleFlip}
          disabled={txStatus.status === 'pending' || isLoading}
          // Flip Button Style
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed text-white px-5 py-3.5 rounded-xl flex items-center justify-center transition-all font-bold shadow-lg hover:shadow-xl transform hover:scale-[1.01] active:scale-[0.99]"
        >
          {txStatus.status === 'pending' ? (
            <>
              <RefreshCw className="animate-spin mr-2" size={18} />
              Flipping...
            </>
          ) : (
            <>
              <Zap className="mr-2" size={18} />
              Flip State!
            </>
          )}
        </button>
      </div>

      {/* Transaction Status */}
      {txStatus.status !== 'idle' && (
        <div className={`rounded-xl p-4 flex items-start mb-6 font-medium animate-in slide-in-from-top shadow-md ${
          txStatus.status === 'success' ? 'bg-green-50 text-green-800 border-2 border-green-300' :
          txStatus.status === 'error' ? 'bg-red-50 text-red-800 border-2 border-red-300' :
          'bg-blue-50 text-blue-800 border-2 border-blue-300'
        }`}>
          {txStatus.status === 'success' ? (
            <CheckCircle className="mr-3 mt-0.5 flex-shrink-0 text-green-600" size={20} />
          ) : (
            <AlertCircle className="mr-3 mt-0.5 flex-shrink-0 text-blue-600" size={20} />
          )}
          <div className="flex-1">
            <p className="font-bold">{txStatus.message}</p>
            {txStatus.hash && (
              <p className="text-xs mt-1 font-mono break-all opacity-80 text-gray-600">
                Tx Hash: {txStatus.hash.slice(0, 16)}...{txStatus.hash.slice(-12)}
              </p>
            )}
          </div>
        </div>
      )}
      
      {/* Contract Info */}
      <div className="bg-gray-100 rounded-xl p-5 border border-gray-200">
        <h4 className="font-bold text-gray-700 mb-4 flex items-center border-b pb-3">
          <div className="w-3 h-3 bg-blue-500 rounded-full mr-3 animate-pulse"></div>
          Contract Metadata
        </h4>
        <div className="text-sm space-y-3">
          <div className="flex justify-between items-center border-b border-gray-200 pb-2">
            <span className="text-gray-600 font-medium">Network: </span>
            <span className="text-gray-900 font-semibold bg-white px-3 py-1 rounded-lg shadow-inner">Passet Hub Testnet</span>
          </div>
          <div className="flex justify-between items-center border-b border-gray-200 pb-2">
            <span className="text-gray-600 font-medium">Contract Address: </span>
            <span className="font-mono text-xs text-gray-900 bg-white px-3 py-1 rounded-lg shadow-inner">0x5f7DE199D70919a14BE72B6D1a8D8545F502A8A5</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600 font-medium">Implementation: </span>
            <span className="text-gray-900 font-semibold bg-white px-3 py-1 rounded-lg shadow-inner">ink! v6</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [account, setAccount] = useState<string | null>(null);

  return (
    <>
      <style>{customStyles}</style>
      <div className="min-h-screen bg-gray-50 font-inter">
        
        <div className="absolute inset-0 bg-glow-purple opacity-30"></div>
        <div className="absolute inset-0 bg-glow-pink opacity-30"></div>
        
        <div className="container mx-auto px-4 py-16 relative z-10">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-block p-1.5 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 shadow-xl">
              <div className="bg-white px-8 py-3 rounded-xl border-4 border-white">
                <h1 className="text-5xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Flipper DApp
                </h1>
              </div>
            </div>
            <p className="text-gray-600 mt-6 max-w-2xl mx-auto text-lg leading-relaxed">
              Interact with an <span className="font-bold text-purple-600">ink! smart contract</span> using Polkadot API. 
              Connect your wallet to flip the contract state on <span className="font-bold text-pink-600">Asset Hub Testnet</span>.
            </p>
          </div>

          {/* Main Content */}
          <div className="max-w-xl mx-auto">
            <WalletConnection onAccountChange={setAccount} />
            <FlipperControls account={account} />
          </div>

          {/* Footer */}
          <div className="text-center mt-20">
            <p className="text-gray-500 mb-4 font-medium text-sm">Built with</p>
            <div className="flex flex-wrap justify-center items-center gap-4">
              <span className="bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-200 font-bold text-sm text-gray-700 hover:scale-105 transition-transform">
                🔗 Polkadot |
              </span>
              <span className="bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-200 font-bold text-sm text-gray-700 hover:scale-105 transition-transform">
                ⚡ ink! v6 |
              </span>
              <span className="bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-200 font-bold text-sm text-gray-700 hover:scale-105 transition-transform">
                 🚀 PAPI |
              </span>
              <span className="bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-200 font-bold text-sm text-gray-700 hover:scale-105 transition-transform">
                ⚛️ React
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
