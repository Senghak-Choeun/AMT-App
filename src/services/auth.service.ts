import { authRequest, publicRequest } from '@/services/apiClient';
import type {
  AuthResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  HealthResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  RegistrationProfile,
} from '@/services/service.dto';

export class AuthService {
  getBackendHealth(): Promise<HealthResponse> {
    return publicRequest<HealthResponse>('/health');
  }

  login(payload: LoginPayload): Promise<AuthResponse> {
    return publicRequest<AuthResponse>('/auth/login', { method: 'POST', data: payload });
  }

  register(payload: RegisterPayload): Promise<RegisterResponse> {
    return publicRequest<RegisterResponse>('/register/register', { method: 'POST', data: payload });
  }

  forgotPassword(payload: ForgotPasswordPayload): Promise<ForgotPasswordResponse> {
    return publicRequest<ForgotPasswordResponse>('/auth/forgot-password', { method: 'POST', data: payload });
  }

  changePassword(token: string, payload: ChangePasswordPayload): Promise<ChangePasswordResponse> {
    return authRequest<ChangePasswordResponse>('/auth/change-password', token, {
      method: 'POST',
      data: payload,
    });
  }

  getRegistrationProfile(token: string): Promise<RegistrationProfile> {
    return authRequest<RegistrationProfile>('/register/me', token);
  }
}

export const authService = new AuthService();
