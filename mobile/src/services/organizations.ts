/**
 * Organizations API Service
 *
 * Fetches organizations from the multi-tenant platform API
 * These endpoints don't require organization context
 */

import axios from 'axios';
import { API_URL } from '../constants/config';
import { Organization } from '../store/organizationStore';

const client = axios.create({
  baseURL: `${API_URL}/api/organizations`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface OrganizationsResponse {
  organizations: Organization[];
}

export interface OrganizationResponse {
  organization: Organization;
}

export interface NearbyParams {
  lat: number;
  lng: number;
  radius?: number;
}

export interface SearchParams {
  q?: string;
  city?: string;
  country?: string;
}

/**
 * Get all active organizations
 */
export async function getOrganizations(): Promise<Organization[]> {
  const response = await client.get<OrganizationsResponse>('/');
  return response.data.organizations;
}

/**
 * Find organizations near a location
 */
export async function getNearbyOrganizations(params: NearbyParams): Promise<Organization[]> {
  const response = await client.get<OrganizationsResponse>('/nearby', {
    params: {
      lat: params.lat,
      lng: params.lng,
      radius: params.radius || 50,
    },
  });
  return response.data.organizations;
}

/**
 * Search organizations by name or location
 */
export async function searchOrganizations(params: SearchParams): Promise<Organization[]> {
  const response = await client.get<OrganizationsResponse>('/search', { params });
  return response.data.organizations;
}

/**
 * Get organization by slug or UUID
 */
export async function getOrganization(slug: string): Promise<Organization> {
  const response = await client.get<OrganizationResponse>(`/${slug}`);
  return response.data.organization;
}
