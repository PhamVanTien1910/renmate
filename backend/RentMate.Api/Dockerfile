# Build context: the backend/ folder (see docker-compose.yml at the repo root).

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Restore first so the package layer is cached until a .csproj changes.
COPY ["RentMate.Api/RentMate.Api.csproj", "RentMate.Api/"]
COPY ["RentMate.Application/RentMate.Application.csproj", "RentMate.Application/"]
COPY ["RentMate.Domain/RentMate.Domain.csproj", "RentMate.Domain/"]
COPY ["RentMate.Infrastructure/RentMate.Infrastructure.csproj", "RentMate.Infrastructure/"]
RUN dotnet restore "RentMate.Api/RentMate.Api.csproj"

COPY . .
RUN dotnet publish "RentMate.Api/RentMate.Api.csproj" \
    -c $BUILD_CONFIGURATION -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
COPY --from=build /app/publish .
USER app
ENTRYPOINT ["dotnet", "RentMate.Api.dll"]
