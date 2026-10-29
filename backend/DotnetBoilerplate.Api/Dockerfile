# Build context: the backend/ folder (see docker-compose.yml at the repo root).

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Restore first so the package layer is cached until a .csproj changes.
COPY ["DotnetBoilerplate.Api/DotnetBoilerplate.Api.csproj", "DotnetBoilerplate.Api/"]
COPY ["DotnetBoilerplate.Application/DotnetBoilerplate.Application.csproj", "DotnetBoilerplate.Application/"]
COPY ["DotnetBoilerplate.Domain/DotnetBoilerplate.Domain.csproj", "DotnetBoilerplate.Domain/"]
COPY ["DotnetBoilerplate.Infrastructure/DotnetBoilerplate.Infrastructure.csproj", "DotnetBoilerplate.Infrastructure/"]
RUN dotnet restore "DotnetBoilerplate.Api/DotnetBoilerplate.Api.csproj"

COPY . .
RUN dotnet publish "DotnetBoilerplate.Api/DotnetBoilerplate.Api.csproj" \
    -c $BUILD_CONFIGURATION -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
COPY --from=build /app/publish .
USER app
ENTRYPOINT ["dotnet", "DotnetBoilerplate.Api.dll"]
