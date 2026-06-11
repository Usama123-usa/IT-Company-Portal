export const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        return axiosError.response?.data?.message || error.message;
    }
    return String(error);
};
