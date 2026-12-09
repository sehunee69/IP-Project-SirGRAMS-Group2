FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish SirGRAMS.API/SirGRAMS.API.csproj -c Release -o /out/api
RUN dotnet publish SirGRAMS.Workers/SirGRAMS.Workers.csproj -c Release -o /out/worker

FROM mcr.microsoft.com/dotnet/aspnet:10.0
COPY --from=build /out/ /app/
WORKDIR /app/api
ENV ASPNETCORE_URLS=http://0.0.0.0:10000
EXPOSE 10000
CMD ["dotnet", "SirGRAMS.API.dll"]
