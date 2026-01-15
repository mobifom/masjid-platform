/**
 * Drupal OAuth2 Configuration
 * Handles authentication with Drupal as OAuth2 provider
 */

const axios = require('axios');

const oauthConfig = {
  drupalBaseUrl: process.env.DRUPAL_BASE_URL || 'http://localhost',
  clientId: process.env.DRUPAL_OAUTH_CLIENT_ID || 'nsia_mobile_app',
  clientSecret: process.env.DRUPAL_OAUTH_CLIENT_SECRET || '',
  tokenEndpoint: '/oauth/token',
  authorizeEndpoint: '/oauth/authorize',
  userInfoEndpoint: '/oauth/userinfo',
  scope: 'authenticated',
};

/**
 * Exchange username/password for OAuth tokens from Drupal
 * Uses the Resource Owner Password Credentials grant
 */
async function getTokensFromCredentials(username, password) {
  try {
    const response = await axios.post(
      `${oauthConfig.drupalBaseUrl}${oauthConfig.tokenEndpoint}`,
      new URLSearchParams({
        grant_type: 'password',
        client_id: oauthConfig.clientId,
        client_secret: oauthConfig.clientSecret,
        username,
        password,
        scope: oauthConfig.scope,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
      tokenType: response.data.token_type,
    };
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      if (status === 400 || status === 401) {
        throw new Error('Invalid username or password');
      }
    }
    throw new Error('Authentication service unavailable');
  }
}

/**
 * Refresh an access token using a refresh token
 * Supports both JWT refresh tokens and Drupal OAuth refresh tokens
 */
async function refreshAccessToken(refreshToken) {
  // First, try to validate as JWT refresh token
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET || 'nsia_jwt_secret_key_2024');

    if (decoded.type === 'refresh') {
      // JWT refresh token is valid - generate new tokens
      const { query } = require('./database');
      const users = await query(
        `SELECT uid, name, mail FROM users_field_data WHERE uid = ? AND status = 1`,
        [decoded.uid]
      );

      if (users && users.length > 0) {
        const user = users[0];
        const newAccessToken = jwt.sign(
          { uid: user.uid, username: user.name, email: user.mail },
          process.env.JWT_SECRET || 'nsia_jwt_secret_key_2024',
          { expiresIn: '24h' }
        );
        const newRefreshToken = jwt.sign(
          { uid: user.uid, type: 'refresh' },
          process.env.JWT_SECRET || 'nsia_jwt_secret_key_2024',
          { expiresIn: '7d' }
        );

        return {
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          expiresIn: 86400,
          tokenType: 'Bearer',
        };
      }
    }
  } catch (jwtError) {
    // Not a valid JWT refresh token, try Drupal OAuth
  }

  // Try Drupal OAuth refresh
  try {
    const response = await axios.post(
      `${oauthConfig.drupalBaseUrl}${oauthConfig.tokenEndpoint}`,
      new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: oauthConfig.clientId,
        client_secret: oauthConfig.clientSecret,
        refresh_token: refreshToken,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
      tokenType: response.data.token_type,
    };
  } catch (error) {
    throw new Error('Failed to refresh token');
  }
}

/**
 * Validate an access token and get user info
 * Supports both JWT tokens (from API login) and Drupal OAuth tokens
 */
async function validateToken(accessToken) {
  // First, try to validate as JWT token
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(accessToken, process.env.JWT_SECRET || 'nsia_jwt_secret_key_2024');

    // JWT token is valid - return user info
    return {
      sub: decoded.uid,
      uid: decoded.uid,
      username: decoded.username,
      email: decoded.email,
    };
  } catch (jwtError) {
    // Not a valid JWT, try Drupal OAuth
  }

  // Try Drupal OAuth validation
  try {
    const response = await axios.get(
      `${oauthConfig.drupalBaseUrl}${oauthConfig.userInfoEndpoint}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      return null; // Token invalid
    }
    throw new Error('Failed to validate token');
  }
}

/**
 * Revoke a token
 */
async function revokeToken(accessToken) {
  try {
    await axios.post(
      `${oauthConfig.drupalBaseUrl}/oauth/revoke`,
      new URLSearchParams({
        token: accessToken,
        client_id: oauthConfig.clientId,
        client_secret: oauthConfig.clientSecret,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );
    return true;
  } catch (error) {
    // Revocation may fail silently
    return false;
  }
}

/**
 * Get the OAuth authorize URL for redirect-based flow
 */
function getAuthorizeUrl(state, redirectUri) {
  const params = new URLSearchParams({
    client_id: oauthConfig.clientId,
    response_type: 'code',
    scope: oauthConfig.scope,
    state,
    redirect_uri: redirectUri,
  });

  return `${oauthConfig.drupalBaseUrl}${oauthConfig.authorizeEndpoint}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
async function exchangeCodeForTokens(code, redirectUri) {
  try {
    const response = await axios.post(
      `${oauthConfig.drupalBaseUrl}${oauthConfig.tokenEndpoint}`,
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: oauthConfig.clientId,
        client_secret: oauthConfig.clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
      tokenType: response.data.token_type,
    };
  } catch (error) {
    throw new Error('Failed to exchange authorization code');
  }
}

module.exports = {
  oauthConfig,
  getTokensFromCredentials,
  refreshAccessToken,
  validateToken,
  revokeToken,
  getAuthorizeUrl,
  exchangeCodeForTokens,
};
