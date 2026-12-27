namespace Allez.Application.Common;

/// <summary>Expected failures. The message is safe to show to API clients.</summary>
public abstract class AppException(string message) : Exception(message);

public sealed class UnauthorizedException(string message) : AppException(message);

public sealed class NotFoundException(string message) : AppException(message);

public sealed class ConflictException(string message) : AppException(message);
