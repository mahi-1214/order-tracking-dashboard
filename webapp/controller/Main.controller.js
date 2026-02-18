sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, JSONModel, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("com.ordertracking.project3.controller.Main", {

        // ===============================
        // INIT
        // ===============================
onInit: function () {

    // 🔥 1️⃣ Always initialize chart model first
    this.getView().setModel(new JSONModel({
        chartData: [],
        amountData: [],
        deliveredCount: 0,
        pendingCount: 0,
        cancelledCount: 0
    }), "chart");

    var oModel = this.getOwnerComponent().getModel();

    if (!oModel) {
        console.error("Default model not found!");
        return;
    }

    var aOrders = oModel.getProperty("/orders");

    if (aOrders) {
        this._prepareChartData(aOrders);
    } else {
        oModel.attachEventOnce("requestCompleted", function () {
            var aOrders = oModel.getProperty("/orders") || [];
            this._prepareChartData(aOrders);
        }.bind(this));
    }
},
        onFilterChange: function (oEvent) {

            var sKey = oEvent.getSource().getSelectedKey();
            var oTable = this.byId("ordersTable");
            var oBinding = oTable.getBinding("items");

            if (!oBinding) {
                return;
            }

            var aFilters = [];

            if (sKey !== "All") {
                aFilters.push(new Filter("status", FilterOperator.EQ, sKey));
            }

            oBinding.filter(aFilters);

            var aFilteredData = oBinding.getCurrentContexts().map(function (oContext) {
                return oContext.getObject();
            });

            this._prepareChartData(aFilteredData);
        },

        // ===============================
        // PREPARE CHART + KPI DATA
        // ===============================
        _prepareChartData: function (aOrders) {

            var oStatusCount = {};
            var oStatusAmount = {};

            var deliveredCount = 0;
            var pendingCount = 0;
            var cancelledCount = 0;

            if (!aOrders || aOrders.length === 0) {

                var oEmptyModel = new JSONModel({
                    chartData: [],
                    amountData: [],
                    deliveredCount: 0,
                    pendingCount: 0,
                    cancelledCount: 0
                });

                this.getView().setModel(oEmptyModel, "chart");
                return;
            }

            aOrders.forEach(function (oOrder) {

                var sStatus = oOrder.status;
                var iAmount = Number(oOrder.amount) || 0;

                // Count per status
                oStatusCount[sStatus] =
                    (oStatusCount[sStatus] || 0) + 1;

                // Amount per status
                oStatusAmount[sStatus] =
                    (oStatusAmount[sStatus] || 0) + iAmount;

                // KPI counters
                if (sStatus === "Delivered") {
                    deliveredCount++;
                } else if (sStatus === "Pending") {
                    pendingCount++;
                } else if (sStatus === "Cancelled") {
                    cancelledCount++;
                }
            });

            var aChartData = [];
            var aAmountData = [];

            Object.keys(oStatusCount).forEach(function (sStatus) {

                aChartData.push({
                    status: sStatus,
                    count: oStatusCount[sStatus]
                });

                aAmountData.push({
                    status: sStatus,
                    amount: oStatusAmount[sStatus]
                });
            });

            var oChartModel = new JSONModel({
                chartData: aChartData,
                amountData: aAmountData,
                deliveredCount: deliveredCount,
                pendingCount: pendingCount,
                cancelledCount: cancelledCount
            });

            this.getView().setModel(oChartModel, "chart");
        }

    });
});
