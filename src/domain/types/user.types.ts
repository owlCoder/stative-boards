export interface UserDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export function fullName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`;
}
