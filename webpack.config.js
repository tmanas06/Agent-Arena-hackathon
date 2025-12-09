const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: './frontend/index.tsx',
  output: {
    path: path.resolve(__dirname, 'dist/frontend'),
    filename: 'bundle.js',
    publicPath: '/'
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
    alias: {
      'react': require.resolve('react'),
      'react-dom': require.resolve('react-dom')
    }
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './frontend/index.html',
      filename: 'index.html'
    })
  ],
  devServer: {
    static: {
      directory: path.join(__dirname, 'dist/frontend')
    },
    port: 3001,
    hot: true,
    historyApiFallback: true,
    allowedHosts: 'all',
    headers: {
      'Content-Security-Policy': "default-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:3000 ws://localhost:8080 http://localhost:3001 https://*.infura.io https://*.alchemy.com; connect-src 'self' http://localhost:3000 ws://localhost:8080 http://localhost:3001 https://*.infura.io https://*.alchemy.com https://*.etherscan.io https://sepolia.etherscan.io wss://*.infura.io wss://*.alchemy.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.ethereum.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
    }
  }
};

